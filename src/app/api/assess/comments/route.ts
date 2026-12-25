import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getOptionalUserId } from '@/lib/auth';
import { getStore } from '@/lib/db';
import { callSarvamChat } from '@/lib/sarvam';

export const maxDuration = 60;

const PostCommentSchema = z.object({
  noteId: z.string().min(1),
  body: z.string().trim().min(2, 'Write a question or reply first.').max(2000),
  inputMode: z.enum(['text', 'code', 'audio_transcript']).default('text'),
});

export async function GET(req: Request) {
  const userId = await getOptionalUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const noteId = searchParams.get('noteId');
  if (!noteId) {
    return NextResponse.json({ error: 'noteId is required' }, { status: 400 });
  }

  const store = getStore();
  const note = await store.getNote(noteId);
  if (!note) return NextResponse.json({ error: 'Note not found' }, { status: 404 });
  if (note.userId !== userId) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const comments = await store.listComments(noteId);
  return NextResponse.json({ comments });
}

export async function POST(req: Request) {
  const userId = await getOptionalUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }

  try {
    const raw = await req.json();
    const parsed = PostCommentSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid comment' },
        { status: 400 }
      );
    }

    const { noteId, body, inputMode } = parsed.data;
    const store = getStore();
    const note = await store.getNote(noteId);
    if (!note) return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    if (note.userId !== userId) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const roadmap = await store.getRoadmap(note.roadmapId);
    const history = (await store.listComments(note.id)).slice(-8);

    const userComment = await store.addComment({
      noteId: note.id,
      userId,
      authorRole: 'user',
      commentKind: 'question',
      inputMode,
      body,
      rubric: null,
    });

    const threadContext = history
      .map((c) => `${c.authorRole === 'user' ? 'Learner' : 'Mentor'}: ${c.body.slice(0, 600)}`)
      .join('\n');

    const replyRes = await callSarvamChat({
      model: 'sarvam-105b-conversations',
      temperature: 0.35,
      maxTokens: 1500,
      messages: [
        {
          role: 'system',
          content: `You are a blunt, helpful mentor answering inside a Twitter/X-style comment thread underneath a practical skill note/assessment.
Keep replies tight (2-5 crisp sentences, direct answer first, no fluffy intro, no em-dashes). Reply in the same language/style the user wrote (English, Hinglish, Tenglish, or regional language). Stay grounded in the active note and task.`,
        },
        {
          role: 'user',
          content: `PATH: ${roadmap?.pathTitle ?? 'Skill Path'}
NOTE HEADLINE: ${note.note.headline}
CORE MODEL: ${note.note.coreMentalModel.slice(0, 700)}
${
  note.assessment
    ? `ACTIVE ASSESSMENT: ${note.assessment.title} — ${note.assessment.prompt}`
    : 'MODE: Concept note Q&A'
}

RECENT THREAD:
${threadContext || '(first comment)'}

NEW COMMENT FROM LEARNER:
${body}`,
        },
      ],
    });

    const aiReply = await store.addComment({
      noteId: note.id,
      userId,
      authorRole: 'ai_mentor',
      commentKind: 'reply',
      inputMode: 'text',
      body: replyRes.content.trim() || 'Could you add one quick detail about your situation so I can answer sharply?',
      rubric: null,
    });

    await store.logUsage({ userId, action: 'comment', estimatedCostInr: 0.03 });

    return NextResponse.json({ userComment, aiReply });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Comment reply failed' },
      { status: 500 }
    );
  }
}
