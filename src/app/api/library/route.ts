import { NextResponse } from 'next/server';
import { getOptionalUserId } from '@/lib/auth';
import { getStore } from '@/lib/db';

export async function GET() {
  const userId = await getOptionalUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }

  const items = await getStore().listAllPodcastsForUser(userId);
  return NextResponse.json({ items });
}

export async function DELETE(req: Request) {
  const userId = await getOptionalUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Missing episode id' }, { status: 400 });
  }

  const removed = await getStore().deletePodcast(id, userId);
  if (!removed) {
    return NextResponse.json({ error: 'Episode not found' }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
