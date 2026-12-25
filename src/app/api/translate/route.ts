import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getOptionalUserId } from '@/lib/auth';
import { getStore, type MentorNoteContent } from '@/lib/db';
import { translateWithMayura } from '@/lib/sarvam';
import { LangStyleSchema } from '@/lib/schemas';

export const maxDuration = 90;

const RequestSchema = z.object({
  noteId: z.string().min(1),
  langStyle: LangStyleSchema,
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
      return NextResponse.json({ error: 'Invalid translation request' }, { status: 400 });
    }

    const { noteId, langStyle } = parsed.data;
    const store = getStore();
    const note = await store.getNote(noteId);
    if (!note) return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    if (note.userId !== userId) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    // English baseline needs 0 API calls!
    if (langStyle === 'en-IN') {
      return NextResponse.json({
        translation: {
          id: 'base-en',
          noteId: note.id,
          langStyle: 'en-IN',
          translatedNote: note.note,
          translatedAssessmentTitle: note.assessment?.title,
          translatedAssessmentPrompt: note.assessment?.prompt,
          translatedIdealOutput: note.assessment?.idealOutput,
          createdAt: note.createdAt,
        },
        cached: true,
      });
    }

    // Check cache first — re-switching languages costs ₹0!
    const cached = await store.getTranslation(note.id, langStyle);
    if (cached) {
      return NextResponse.json({ translation: cached, cached: true });
    }

    const src = note.note;
    const tr = (text: string) =>
      translateWithMayura({ text, targetLangStyle: langStyle, sourceLanguageCode: 'en-IN' });

    // Translate key narrative blocks in parallel while keeping API credit usage tidy
    const [headline, coreMentalModel, bluntCritique, actionPlaybook, indianExamples] =
      await Promise.all([
        tr(src.headline),
        tr(src.coreMentalModel),
        tr(src.bluntCritique),
        Promise.all(src.actionPlaybook.map((step) => tr(step))),
        Promise.all(
          src.indianExamples.map(async (ex) => ({
            scenario: await tr(ex.scenario),
            rookieMove: await tr(ex.rookieMove),
            proMove: await tr(ex.proMove),
          }))
        ),
      ]);

    const translatedNote: MentorNoteContent = {
      headline,
      coreMentalModel,
      bluntCritique,
      indianExamples,
      actionPlaybook,
      copyableScript: src.copyableScript, // Keep copy-paste outreach scripts cleanly usable
    };

    let translatedAssessmentTitle: string | undefined;
    let translatedAssessmentPrompt: string | undefined;
    let translatedIdealOutput: string | undefined;

    if (note.assessment) {
      [translatedAssessmentTitle, translatedAssessmentPrompt] = await Promise.all([
        tr(note.assessment.title),
        tr(note.assessment.prompt),
      ]);
      translatedIdealOutput = note.assessment.idealOutput;
    }

    const saved = await store.saveTranslation({
      noteId: note.id,
      langStyle,
      translatedNote,
      translatedAssessmentTitle,
      translatedAssessmentPrompt,
      translatedIdealOutput,
    });

    await store.logUsage({
      userId,
      action: 'translate',
      estimatedCostInr: 4.5,
    });

    return NextResponse.json({ translation: saved, cached: false });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Translation failed' },
      { status: 500 }
    );
  }
}
