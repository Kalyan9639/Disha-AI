import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getOptionalUserId } from '@/lib/auth';
import { getStore } from '@/lib/db';
import { parseListField, parseMarkdownKV } from '@/lib/md-parser';
import { callSarvamMarkdown, scoreWithPrism, type PrismQuestionDef } from '@/lib/sarvam';
import {
  checkCopyPasteOverlap,
  computePrismRubricOutcome,
} from '@/lib/schemas';

export const maxDuration = 90;

const RequestSchema = z.object({
  noteId: z.string().min(1),
  inputMode: z.enum(['text', 'code', 'audio_transcript']).default('text'),
  content: z.string().trim().min(2, 'Please enter or record your attempt first.').max(6000),
});

export async function POST(req: Request) {
  const userId = await getOptionalUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid submission' },
        { status: 400 }
      );
    }

    const { noteId, inputMode, content } = parsed.data;
    const store = getStore();
    const note = await store.getNote(noteId);
    if (!note) return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    if (note.userId !== userId) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    if (!note.assessment) {
      return NextResponse.json(
        { error: 'This module is a concept note and does not require assessment submission.' },
        { status: 400 }
      );
    }

    const roadmap = await store.getRoadmap(note.roadmapId);

    // Deterministic Anti-Copy-Paste Guard: block echoing the prompt or the 10/10 Ideal Output benchmark
    const copyCheck = checkCopyPasteOverlap(content, [
      note.assessment.prompt,
      note.assessment.idealOutput,
    ]);
    if (copyCheck.isCopied) {
      return NextResponse.json(
        {
          error:
            'That closely matches the task prompt or sample benchmark. Write or speak it in your own words for a real client situation so the feedback helps you.',
        },
        { status: 422 }
      );
    }

    // 1. Append user submission straight into the X-style comment thread
    const userComment = await store.addComment({
      noteId: note.id,
      userId,
      authorRole: 'user',
      commentKind: 'submission',
      inputMode,
      body: content,
      rubric: null,
    });

    const criteria =
      note.assessment.prismRubric.length > 0
        ? note.assessment.prismRubric
        : [
            {
              key: 'c1',
              label: 'Specific & Concrete',
              question: 'Is the submission concrete and specific rather than vague filler?',
            },
            {
              key: 'c2',
              label: 'Practical Usability',
              question: 'Could a real client, employer, or reader act on this immediately?',
            },
            {
              key: 'c3',
              label: 'Strong Framing',
              question: 'Does it communicate value confidently without sounding desperate or generic?',
            },
            {
              key: 'c4',
              label: 'Follows Playbook',
              question: 'Does it clearly apply the core lesson taught in the task prompt?',
            },
          ];

    // 2. Stage 1 & 2: Anti-Sycophancy Sarvam Prism calibrated binary checks
    const prismQuestions: Record<string, PrismQuestionDef> = {
      relevance_gate: {
        type: 'noul',
        instructions:
          'Is the user submission a genuine, coherent, on-topic attempt at completing the assigned task (not gibberish, spam, single word, or off-topic)?',
      },
    };
    for (const crit of criteria) {
      prismQuestions[crit.key] = {
        type: 'noul',
        instructions: crit.question,
      };
    }

    const prismState = `ASSIGNED TASK: ${note.assessment.title}
TASK PROMPT: ${note.assessment.prompt}
PATH: ${roadmap?.pathTitle ?? 'Career Skill'}
SUBMISSION MODE: ${inputMode}
USER SUBMISSION:
"""
${content}
"""`;

    const prismRes = await scoreWithPrism({
      state: prismState,
      questions: prismQuestions,
    });

    const rubricResult = computePrismRubricOutcome(
      prismRes.yesProbabilities.relevance_gate ?? 0,
      criteria,
      prismRes.yesProbabilities
    );

    // 3. Stage 3: Evidence-anchored critique in resilient Markdown `# keyword` / `---` format
    const critiqueMd = await callSarvamMarkdown({
      system: `You are a blunt, supportive mentor replying directly in a Twitter/X-style comment thread under an assignment post.
CRITICAL ANTI-SYCOPHANCY RULE: The pass/fail verdict below was computed objectively. DO NOT contradict it, DO NOT flatter a failed submission, and DO NOT give generic praise.
Quote exact short snippets from the user's submission (or note if it was gibberish/empty), state clearly what passed or missed, and provide one concrete upgraded rewrite they can copy and use in real life. No em-dashes.

RESPOND STRICTLY IN MARKDOWN USING \`# keyword\` AND \`---\`:

# observed_evidence
- Exact observation 1
- Exact observation 2
---
# specific_gaps
- Clear gap 1 (leave blank if none)
---
# reply_message
2-4 crisp direct mentor sentences in natural conversational tone (thread reply length).
---
# ready_to_use_upgrade
Concrete rewritten version matching the prompt, ready to send or run.`,
      user: `TASK: ${note.assessment.title} — ${note.assessment.prompt}
LOCKED VERDICT: ${rubricResult.overallPassed ? 'PASS' : 'NEEDS REVISION'} (${rubricResult.scorePercent}%)
TASK ALIGNMENT: ${rubricResult.relevancePassed ? 'PASS' : 'FAIL'} (${Math.round(rubricResult.relevanceProb * 100)}%)
CRITERIA RESULTS:
${rubricResult.criteria
  .map((c) => `- ${c.label}: ${c.passed ? 'PASS' : 'FAIL'} (${Math.round(c.prob * 100)}%)`)
  .join('\n')}

USER SUBMISSION:
"""
${content}
"""`,
      maxTokens: 3000,
      temperature: 0.25,
    });

    const critiqueKV = parseMarkdownKV(critiqueMd);
    const enrichedRubric = {
      ...rubricResult,
      observedEvidence: parseListField(critiqueKV.observed_evidence, 5),
      specificGaps: parseListField(critiqueKV.specific_gaps, 5),
      readyToUseUpgrade: critiqueKV.ready_to_use_upgrade || undefined,
    };

    const replyBody =
      critiqueKV.reply_message ||
      (rubricResult.overallPassed
        ? 'Solid attempt. You cleared the core checks cleanly. Review the breakdown below and compare with the ideal example to sharpen it even further.'
        : 'Not quite there yet. Check the failed points below, tighten your submission, and post a revision right in this thread.');

    const aiEvalComment = await store.addComment({
      noteId: note.id,
      userId,
      authorRole: 'ai_mentor',
      commentKind: 'evaluation',
      inputMode: 'text',
      body: replyBody,
      rubric: enrichedRubric,
    });

    let xpAwarded = 0;
    if (rubricResult.overallPassed && !note.completed && roadmap) {
      xpAwarded = note.assessment.xpReward || 150;
      await store.updateNote(note.id, { completed: true });
      await store.addXpToJourney(roadmap.journeyId, xpAwarded);
    }

    await store.logUsage({ userId, action: 'evaluate', estimatedCostInr: 0.08 });

    return NextResponse.json({
      userComment,
      aiEvalComment,
      passed: rubricResult.overallPassed,
      completed: rubricResult.overallPassed || note.completed,
      xpAwarded,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Evaluation failed' },
      { status: 500 }
    );
  }
}
