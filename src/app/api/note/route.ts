import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getOptionalUserId } from '@/lib/auth';
import { getStore, type AssessmentSpec, type MentorNoteContent } from '@/lib/db';
import { parseListField, parseMarkdownKV, parseMarkdownRecords } from '@/lib/md-parser';
import { callSarvamMarkdown } from '@/lib/sarvam';

export const maxDuration = 120;

const RequestSchema = z.object({
  roadmapId: z.string().min(1),
  skillSlug: z.string().min(1),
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
      return NextResponse.json({ error: 'Missing roadmapId or skillSlug' }, { status: 400 });
    }

    const store = getStore();
    const roadmap = await store.getRoadmap(parsed.data.roadmapId);
    if (!roadmap) return NextResponse.json({ error: 'Roadmap not found' }, { status: 404 });
    if (roadmap.userId !== userId) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const journey = await store.getJourney(roadmap.journeyId);
    if (journey?.activePathId && roadmap.pathId !== journey.activePathId) {
      return NextResponse.json(
        { error: 'This lesson belongs to an unselected path and is locked.' },
        { status: 403 }
      );
    }

    const mod = roadmap.modules.find((m) => m.skillSlug === parsed.data.skillSlug);
    if (!mod) return NextResponse.json({ error: 'Lesson module not found' }, { status: 404 });

    const existing = await store.getNoteBySlug(roadmap.id, mod.skillSlug);
    if (existing) {
      const [translations, podcastDrafts, podcasts, comments] = await Promise.all([
        store.listTranslationsByNote(existing.id),
        store.listPodcastDraftsByNote(existing.id),
        store.listPodcastsByNote(existing.id),
        store.listComments(existing.id),
      ]);
      return NextResponse.json({
        note: existing,
        translations,
        podcastDrafts,
        podcasts,
        comments,
        cached: true,
      });
    }

    const selectedPath = journey?.paths.find((p) => p.id === roadmap.pathId);
    const isMilestone = mod.moduleType === 'milestone';

    const mdOutput = await callSarvamMarkdown({
      system: `You are a practical, experienced 2026 Indian mentor teaching someone to do real work MANUALLY and independently (no vague advice, no fluff, no hype).
Write a thorough, crystal-clear, scannable Lesson Guide (~650 to 900 words total).
Write in direct English (users can switch reading or podcast language into Hinglish, Tenglish, or 10 Indian languages on demand). No em-dashes.
Use concrete Indian context (₹ INR, WhatsApp/LinkedIn/email/phone calls, Tier-1 & Tier-2 SME realities).

RESPOND STRICTLY IN THIS MARKDOWN FORMAT USING \`# keyword\` AND \`---\`:

# headline
Memorable 6-12 word takeaway
---
# core_mental_model
Two clear paragraphs explaining the real-world principle behind this lesson.
---
# manual_step_1
Short Step Title :: Exact instructions for what the learner physically does first by hand :: How to check they did it right
---
# manual_step_2
Short Step Title :: Exact instructions for the second manual execution step :: Verification check
---
# manual_step_3
Short Step Title :: Exact instructions for the third manual execution step :: Verification check
---
# manual_step_4
Short Step Title :: Exact instructions for finalizing and reviewing their work manually :: Verification check
---
# blunt_critique
One sharp paragraph exposing the comfortable excuse beginners hide behind and why it costs them real income.
---
# example_1_scenario
Specific Indian scenario
---
# example_1_rookie
Exact weak move beginners do
---
# example_1_pro
Exact confident move experienced practitioners do
---
# example_2_scenario
Second specific Indian scenario
---
# example_2_rookie
Weak move
---
# example_2_pro
Pro move
---
# common_mistakes
- Specific mistake 1
- Specific mistake 2
- Specific mistake 3
---
# action_playbook
- Concrete action 1 today
- Concrete action 2 today
- Concrete action 3 today
- Concrete action 4 today
---
# copyable_script
One realistic, ready-to-adapt template, checklist, or message the user can use immediately
${
  isMilestone
    ? `---
# assessment_mode
ai_evaluated OR self_assessed
(Use ai_evaluated ONLY when deliverable can be pasted as text/code or spoken in <=28s audio and verified fairly; use self_assessed for multi-tool/offline work.)
---
# assessment_title
Sharp practical challenge headline
---
# assessment_prompt
Clear 2-3 sentence real-world challenge (written like an engaging X/Twitter post).
---
# deliverable_hint
What to paste, speak, or finish offline
---
# accepted_inputs
text | audio
---
# why_this_mode
One honest sentence explaining why direct review or human self-check fits better.
---
# ideal_output
Concrete 10/10 benchmark example showing exact real-world quality.
---
# red_flags
- Red flag 1
- Red flag 2
- Red flag 3
---
# self_checklist
- Check 1
- Check 2
- Check 3
- Check 4
---
# rubric_1
Short Label :: Strict binary YES/NO question verifying observable trait 1?
---
# rubric_2
Short Label :: Strict binary YES/NO question verifying observable trait 2?
---
# rubric_3
Short Label :: Strict binary YES/NO question verifying observable trait 3?
---
# rubric_4
Short Label :: Strict binary YES/NO question verifying observable trait 4?`
    : ''
}`,
      user: `USER ORIGINAL GOAL: ${journey?.goalText ?? 'Build independent income and practical leverage'}
PATH: ${roadmap.pathTitle}
PHASE: ${mod.phase ? `Phase ${mod.phase} · ${mod.phaseTitle}` : 'Core Curriculum'}
HUMAN EDGE: ${selectedPath?.aiResilience ?? 'High-trust human communication and execution'}
BIGGEST TRAP: ${selectedPath?.biggestTrap ?? 'Acting like a commodity executor'}
LESSON TITLE: ${mod.title}
MANUAL DELIVERABLE: ${mod.manualDeliverable ?? mod.outcome}
TOOLS: ${(mod.toolsNeeded ?? []).join(', ') || 'Free everyday tools'}
FOCUS: ${mod.focusTag}
TYPE: ${mod.moduleType}
WHY IT MATTERS: ${mod.whyItMatters}
TARGET OUTCOME: ${mod.outcome}`,
      maxTokens: 7000,
      temperature: 0.35,
    });

    const kv = parseMarkdownKV(mdOutput);
    const data =
      Object.keys(kv).length >= 3 ? kv : parseMarkdownRecords(mdOutput, 'headline')[0] ?? {};

    const manualSteps = [
      data.manual_step_1,
      data.manual_step_2,
      data.manual_step_3,
      data.manual_step_4,
    ]
      .filter((s): s is string => Boolean(s && s.trim().length > 8))
      .map((raw, i) => {
        const parts = raw.split('::').map((p) => p.trim());
        if (parts.length >= 2) {
          return {
            step: parts[0] || `Step ${i + 1}`,
            detail: parts[1],
            checkHint: parts[2] || undefined,
          };
        }
        return {
          step: `Step ${i + 1}`,
          detail: raw.trim(),
        };
      });

    const examples = [
      data.example_1_scenario
        ? {
            scenario: data.example_1_scenario,
            rookieMove: data.example_1_rookie || 'Accepting vague terms immediately.',
            proMove: data.example_1_pro || 'Clarifying outcome and scope before quoting.',
          }
        : null,
      data.example_2_scenario
        ? {
            scenario: data.example_2_scenario,
            rookieMove: data.example_2_rookie || 'Dropping price under first pushback.',
            proMove: data.example_2_pro || 'Adjusting scope instead of cutting your rate.',
          }
        : null,
    ].filter((x): x is NonNullable<typeof x> => Boolean(x));

    const playbook = parseListField(data.action_playbook, 6);
    const commonMistakes = parseListField(data.common_mistakes, 5);

    const noteContent: MentorNoteContent = {
      headline: data.headline || mod.title,
      coreMentalModel: data.core_mental_model || `${mod.whyItMatters} ${mod.outcome}`,
      manualSteps: manualSteps.length > 0 ? manualSteps : undefined,
      bluntCritique:
        data.blunt_critique ||
        'Most learners keep collecting advice instead of shipping messy manual reps to real people.',
      indianExamples:
        examples.length >= 1
          ? examples
          : [
              {
                scenario: `Client negotiation in ${roadmap.pathTitle}`,
                rookieMove: 'Sending long generic pitches and discounting fast.',
                proMove: 'Leading with one concrete diagnosis and defending scope.',
              },
            ],
      commonMistakes: commonMistakes.length > 0 ? commonMistakes : undefined,
      actionPlaybook:
        playbook.length >= 2
          ? playbook
          : [
              'Identify one concrete problem worth paying for.',
              'Complete the manual walkthrough above with a real example.',
              'Ask one low-friction yes/no next step.',
            ],
      copyableScript: data.copyable_script || undefined,
    };

    let assessment: AssessmentSpec | null = null;
    if (isMilestone && (data.assessment_prompt || data.assessment_title)) {
      const mode: AssessmentSpec['mode'] = (data.assessment_mode ?? '')
        .toLowerCase()
        .includes('self')
        ? 'self_assessed'
        : 'ai_evaluated';

      const acceptedRaw = parseListField(data.accepted_inputs, 3).map((x) => x.toLowerCase());
      const acceptedInputs: Array<'text' | 'code' | 'audio'> = [];
      if (acceptedRaw.some((x) => x.includes('text'))) acceptedInputs.push('text');
      if (acceptedRaw.some((x) => x.includes('code'))) acceptedInputs.push('code');
      if (acceptedRaw.some((x) => x.includes('audio') || x.includes('voice'))) acceptedInputs.push('audio');
      if (acceptedInputs.length === 0) acceptedInputs.push('text', 'audio');

      const rubricEntries = [data.rubric_1, data.rubric_2, data.rubric_3, data.rubric_4]
        .filter((r): r is string => Boolean(r && r.trim().length > 6))
        .map((line, i) => {
          const [labelPart, qPart] = line.split('::');
          if (qPart) {
            return {
              key: `c${i + 1}`,
              label: labelPart.trim().slice(0, 48),
              question: qPart.trim(),
            };
          }
          return {
            key: `c${i + 1}`,
            label: `Check ${i + 1}`,
            question: line.trim(),
          };
        });

      const redFlags = parseListField(data.red_flags, 5);
      const checklist = parseListField(data.self_checklist, 6);

      assessment = {
        mode,
        title: data.assessment_title || `Practice: ${mod.title}`,
        prompt:
          data.assessment_prompt ||
          `Apply "${mod.title}" manually to a realistic Indian client or work scenario.`,
        deliverableHint: data.deliverable_hint || 'Share a concrete draft or short spoken response.',
        acceptedInputs,
        whyThisMode:
          data.why_this_mode ||
          (mode === 'ai_evaluated'
            ? 'Written or spoken replies can be reviewed directly against clear pass criteria.'
            : 'Real-world execution is best checked against a concrete benchmark.'),
        idealOutput:
          data.ideal_output ||
          'A sharp, concise response focused on measurable client value, firm scope, and one clear next step.',
        redFlags:
          redFlags.length >= 2
            ? redFlags
            : ['Generic filler language', 'Cutting rate without changing scope'],
        selfChecklist:
          checklist.length >= 2
            ? checklist
            : ['Focused on a specific problem', 'Clear next step included', 'Confident tone without apologies'],
        prismRubric: rubricEntries,
        xpReward: 150,
      };
    }

    const note = await store.createNote({
      roadmapId: roadmap.id,
      userId,
      skillSlug: mod.skillSlug,
      moduleType: mod.moduleType,
      baseLang: 'en-IN',
      note: noteContent,
      assessment,
      completed: false,
      selfCheckState: [],
    });

    return NextResponse.json({
      note,
      translations: [],
      podcastDrafts: [],
      podcasts: [],
      comments: [],
      cached: false,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Note generation failed' },
      { status: 500 }
    );
  }
}
