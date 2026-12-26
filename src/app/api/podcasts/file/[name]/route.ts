import fs from 'node:fs/promises';
import { NextResponse } from 'next/server';
import { getStore } from '@/lib/db';
import { SupabaseStore } from '@/lib/db/supabase-store';

export async function GET(
  req: Request,
  context: { params: Promise<{ name: string }> }
) {
  const { name } = await context.params;
  const store = getStore();

  // Supabase Storage: redirect to a short-lived signed URL for zero-copy byte-range streaming
  if (store instanceof SupabaseStore) {
    const signedUrl = await store.getPodcastSignedUrl(name, 3600);
    if (!signedUrl) {
      return new Response('Podcast audio not found', { status: 404 });
    }
    return NextResponse.redirect(signedUrl, {
      status: 302,
      headers: { 'Cache-Control': 'private, max-age=1800' },
    });
  }

  // Local fallback: serve directly from `.local-data/podcasts/`
  const filePath = store.getPodcastFilePath(name);
  if (!filePath) {
    return new Response('Invalid filename', { status: 400 });
  }

  const contentType = name.toLowerCase().endsWith('.mp3') ? 'audio/mpeg' : 'audio/wav';

  try {
    const data = await fs.readFile(filePath);
    const total = data.length;
    const rangeHeader = req.headers.get('range');

    if (rangeHeader) {
      const match = rangeHeader.match(/bytes=(\d+)-(\d*)/);
      if (match) {
        const start = Number(match[1]);
        const end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
        if (start >= 0 && start <= end && end < total) {
          const slice = data.subarray(start, end + 1);
          return new Response(new Uint8Array(slice), {
            status: 206,
            headers: {
              'Content-Type': contentType,
              'Content-Length': String(slice.length),
              'Content-Range': `bytes ${start}-${end}/${total}`,
              'Accept-Ranges': 'bytes',
              'Cache-Control': 'public, max-age=31536000, immutable',
            },
          });
        }
      }
    }

    return new Response(new Uint8Array(data), {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(total),
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return new Response('Podcast audio not found', { status: 404 });
  }
}
