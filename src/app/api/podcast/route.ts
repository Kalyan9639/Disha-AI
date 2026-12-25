import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getOptionalUserId } from '@/lib/auth';
import { getStore, type PodcastDurationMode } from '@/lib/db';
import {
  callSarvamChat,
  synthesizeSoloPodcastMp3,
  translateForSpokenAudio,
} from '@/lib/sarvam';
import { LangStyleSchema } from '@/lib/schemas';

export const maxDuration = 300;

const RequestSchema = z.object({
  noteId: z.string().min(1),
  langStyle: LangStyleSchema.default('en-IN'),
  durationMinutes: z.union([z.literal(5), z.literal(10), z.literal(15)]).default(5),
  forceRegenerate: z.boolean().optional(),
});

const DURATION_SPECS: Record<
  5 | 10 | 15,
  { minChars: number; maxChars: number; targetWords: string; maxTokens: number; arc: string }
> = {
  5: {
    minChars: 3700,
    maxChars: 4550,
    targetWords: '680 to 760 words',
    maxTokens: 2800,
    arc: 'Cold open hook -> One relatable Indian mistake story -> Core principle explained simply -> Hands-on manual walkthrough -> Honest pushback on the common excuse -> 48-hour action challenge.',
  },
  10: {
    minChars: 7400,
    maxChars: 9100,
    targetWords: '1,350 to 1,520 words',
    maxTokens: 4800,
    arc: 'Vivid cold open story -> Why typical advice fails in India -> Deep mental model breakdown with real rupee math -> Complete step-by-step manual walkthrough -> Rookie vs Pro scenario contrast -> Honest self-critique moment -> Common traps & recovery -> 7-day execution challenge.',
  },
  15: {
    minChars: 11200,
    maxChars: 13600,
    targetWords: '2,000 to 2,300 words',
    maxTokens: 6800,
    arc: 'Compelling cold open scene -> Real stakes of staying stuck in commodity work -> Deep mental model with 2 vivid Indian case studies and rupee math -> Full end-to-end manual walkthrough with reflective pauses -> Live-sounding objection handling & scripts spoken naturally -> Tough mentor pushback -> Mistakes breakdown -> Concrete 14-day field playbook & memorable closing.',
  },
};

function toModeKey(mins: 5 | 10 | 15): PodcastDurationMode {
  return `${mins}m` as PodcastDurationMode;
}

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
        { error: parsed.error.issues[0]?.message ?? 'Invalid podcast request' },
        { status: 400 }
      );
    }

    const { noteId, langStyle, durationMinutes, forceRegenerate } = parsed.data;
    const durationMode = toModeKey(durationMinutes);
    const store = getStore();
    const note = await store.getNote(noteId);
    if (!note) return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    if (note.userId !== userId) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    // Instant replay when this exact language + duration already exists in the library
    if (!forceRegenerate) {
      const cached = await store.getPodcast(note.id, langStyle, durationMode);
      if (cached) {
        return NextResponse.json({ podcast: cached, cached: true });
      }
    }

    // Soft daily credit protection
    const maxPerDay = Number(process.env.MAX_PODCASTS_PER_USER_PER_DAY || 8);
    const recentCount = await store.countRecentUsage(userId, 'podcast', 24 * 60 * 60 * 1000);
    if (recentCount >= maxPerDay) {
      return NextResponse.json(
        {
          error: `Daily audio generation limit (${maxPerDay}/day) reached. Saved episodes in your Audio Library replay for free.`,
        },
        { status: 429 }
      );
    }

    // STEP 1: Get or draft the authentic Indian-English master script via Gemma 4 31B
    // (Gemma 4 excels at vivid, authentic English audio scripts; we cache the English master
    //  so switching languages later reuses it without re-drafting!)
    let englishMaster = !forceRegenerate
      ? (await store.getPodcastDraft(note.id, 'en-IN', durationMinutes))?.scriptText ?? ''
      : '';
    let modelUsed = 'gemma4';

    if (!englishMaster || englishMaster.length < 400) {
      const roadmap = await store.getRoadmap(note.roadmapId);
      const journey = roadmap ? await store.getJourney(roadmap.journeyId) : null;
      const spec = DURATION_SPECS[durationMinutes];

      const manualWalkthroughText = (note.note.manualSteps ?? [])
        .map(
          (s, i) =>
            `Step ${i + 1} (${s.step}): ${s.detail}${s.checkHint ? ` Check: ${s.checkHint}` : ''}`
        )
        .join('\n');

      const examplesText = note.note.indianExamples
        .map(
          (e, i) =>
            `Scenario ${i + 1}: ${e.scenario}. Weak move: ${e.rookieMove}. Pro move: ${e.proMove}.`
        )
        .join('\n');

      const systemPrompt = `You are a seasoned, authentic Indian solo podcast host speaking directly into a microphone to one ambitious friend who wants real practical mastery beyond one rigid 9-to-5 job.

VOICE & AUTHENTICITY:
- Sound completely human, warm, sharp, and grounded in Indian reality (WhatsApp conversations, Tier-1 and Tier-2 realities, real rupee math, awkward first calls).
- ZERO robotic intro clichés ("Welcome back to another episode..."), ZERO corporate fluff, ZERO hype.
- Vary sentence rhythm naturally. Ask thoughtful rhetorical questions. Turn manual steps and examples into vivid spoken stories — never read bullet points robotically.

TARGET DURATION & LENGTH:
- Exact duration target: ${durationMinutes} minutes (${spec.targetWords}).
- STRICT character length: ${spec.minChars} to ${spec.maxChars} characters.
- Story Arc: ${spec.arc}

STRICT SPOKEN-AUDIO OUTPUT RULES:
- Write in crisp, natural Indian English ONLY (non-English languages are translated cleanly by Sarvam Mayura afterwards so pronunciation stays natural).
- Output pure spoken paragraphs ONLY.
- NO speaker labels ("Host:", "Mentor:").
- NO stage directions or brackets ("[pause]", "[music]", "(chuckles)").
- NO markdown formatting (*, #, -, **, backticks, numbered lists).
- NO emojis or awkward symbols like "::" or "->".`;

      const userPrompt = `CONTEXT:
Learner's goal: ${journey?.goalText ?? 'Build practical, self-reliant income'}
Chosen path: ${roadmap?.pathTitle ?? 'Independent modern skill'}

LESSON CONTENT TO TURN INTO AN AUTHENTIC ${durationMinutes}-MINUTE SOLO PODCAST:
Headline: ${note.note.headline}
Core Mental Model: ${note.note.coreMentalModel}
Manual Step-by-Step Walkthrough:
${manualWalkthroughText || 'Break down the practical execution steps from the playbook.'}
Blunt Critique: ${note.note.bluntCritique}
Real Indian Scenarios:
${examplesText}
Common Mistakes: ${(note.note.commonMistakes ?? []).join(' | ') || 'Skipping manual practice.'}
Action Playbook: ${note.note.actionPlaybook.join(' | ')}
Template / Script to weave in naturally: ${note.note.copyableScript ?? 'None'}

Write the complete ${durationMinutes}-minute spoken script now.`;

      let rawContent = '';
      try {
        const gemmaRes = await callSarvamChat({
          model: 'gemma4',
          temperature: 0.65,
          maxTokens: spec.maxTokens,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        });
        rawContent = gemmaRes.content;
      } catch {
        modelUsed = 'sarvam-105b-conversations';
        const fbRes = await callSarvamChat({
          model: 'sarvam-105b-conversations',
          temperature: 0.6,
          maxTokens: spec.maxTokens,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        });
        rawContent = fbRes.content;
      }

      englishMaster = rawContent
        .replace(/```[\s\S]*?```/g, '')
        .replace(/\[[^\]]*\]/g, '')
        .replace(/\([^)]*(?:pause|beat|laugh|chuckle|sigh|music|tone)[^)]*\)/gi, '')
        .replace(/[*#_`~>]+/g, '')
        .replace(/^\s*(Host|Mentor|Narrator|Speaker)\s*:\s*/gim, '')
        .replace(/^\s*[-•]\s+/gm, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
        .slice(0, 15200);

      if (englishMaster.length < 350) {
        return NextResponse.json(
          { error: 'Could not draft a full podcast script. Please retry.' },
          { status: 502 }
        );
      }

      // Cache English master draft for future language switches
      await store.savePodcastDraft({
        noteId: note.id,
        langStyle: 'en-IN',
        durationMinutes,
        scriptText: englishMaster,
        charCount: englishMaster.length,
        wordCount: englishMaster.split(/\s+/).filter(Boolean).length,
        estimatedMinutes: Number((englishMaster.length / 850).toFixed(1)),
        estimatedTtsCostInr: Number(((englishMaster.length / 1000) * 2.0).toFixed(2)),
        modelUsed,
      });
    }

    // STEP 2: For any non-English language (Hinglish, Tenglish, Hindi, Telugu, Tamil, etc.),
    // translate the authentic Gemma 4 English script with Mayura v1 `spoken-form-in-native`
    // so Bulbul v4-flash delivers natural pronunciation & spoken numbers!
    const spokenScript =
      langStyle === 'en-IN'
        ? englishMaster
        : await translateForSpokenAudio({
            englishScript: englishMaster,
            targetLangStyle: langStyle,
          });

    // STEP 3: Synthesize compressed MP3 via Bulbul v4-flash (zero ffmpeg!)
    const synth = await synthesizeSoloPodcastMp3({
      scriptText: spokenScript,
      langStyle,
      pace: 1.02,
    });

    const podcast = await store.savePodcast(
      {
        noteId: note.id,
        langStyle,
        durationMode,
        durationMinutes,
        codec: 'mp3',
        modelUsed: langStyle === 'en-IN' ? modelUsed : `${modelUsed}+mayura`,
        scriptText: spokenScript,
        durationSeconds: synth.durationSeconds,
        charCount: spokenScript.length,
        speakerId: synth.speakerId,
      },
      synth.mp3
    );

    const estCost = Number(((spokenScript.length / 1000) * 2.0 + (langStyle === 'en-IN' ? 0.25 : 2.5)).toFixed(2));
    await store.logUsage({
      userId,
      action: 'podcast',
      estimatedCostInr: estCost,
    });

    return NextResponse.json({ podcast, cached: false });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Podcast generation failed' },
      { status: 500 }
    );
  }
}
