import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getOptionalUserId } from '@/lib/auth';
import { getStore } from '@/lib/db';

const RequestSchema = z.object({
  noteId: z.string().min(1),
  checkedIndices: z.array(z.number().int().min(0).max(20)),
  markConceptDone: z.boolean().optional(),
});

export async function POST(req: Request) {
  const userId = await getOptionalUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }

  const body = await req.json();
  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid self-check request' }, { status: 400 });
  }

  const store = getStore();
  const note = await store.getNote(parsed.data.noteId);
  if (!note) return NextResponse.json({ error: 'Note not found' }, { status: 404 });
  if (note.userId !== userId) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const roadmap = await store.getRoadmap(note.roadmapId);

  let nowCompleted = note.completed;
  let xpAwarded = 0;

  if (parsed.data.markConceptDone && note.moduleType === 'concept') {
    if (!note.completed) {
      xpAwarded = 50;
      nowCompleted = true;
    }
  } else if (note.assessment) {
    const required = note.assessment.selfChecklist.length;
    const uniqueChecked = new Set(parsed.data.checkedIndices.filter((i) => i < required));
    if (uniqueChecked.size >= required && !note.completed) {
      xpAwarded = note.assessment.xpReward || 120;
      nowCompleted = true;
    }
  }

  await store.updateNote(note.id, {
    selfCheckState: Array.from(new Set(parsed.data.checkedIndices)),
    completed: nowCompleted,
  });

  if (xpAwarded > 0 && roadmap) {
    await store.addXpToJourney(roadmap.journeyId, xpAwarded);
  }

  return NextResponse.json({
    completed: nowCompleted,
    selfCheckState: Array.from(new Set(parsed.data.checkedIndices)),
    xpAwarded,
  });
}
