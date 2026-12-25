import { NextResponse } from 'next/server';
import { getOptionalUserId } from '@/lib/auth';
import { getStore, type SkillNoteRecord } from '@/lib/db';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const userId = await getOptionalUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }

  const { id } = await context.params;
  const store = getStore();
  const journey = await store.getJourney(id);
  if (!journey) {
    return NextResponse.json({ error: 'Journey not found' }, { status: 404 });
  }
  if (journey.userId !== userId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // Only serve the locked active path's roadmap — unselected paths stay strictly read-only history.
  const lockedRoadmap = journey.activePathId
    ? await store.getRoadmapByPath(journey.id, journey.activePathId)
    : null;
  const notes: SkillNoteRecord[] = lockedRoadmap
    ? await store.listNotesByRoadmap(lockedRoadmap.id)
    : [];

  return NextResponse.json({
    journey,
    roadmap: lockedRoadmap,
    notes,
  });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const userId = await getOptionalUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }

  const { id } = await context.params;
  const deleted = await getStore().deleteJourney(id, userId);
  if (!deleted) {
    return NextResponse.json({ error: 'Journey not found' }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
