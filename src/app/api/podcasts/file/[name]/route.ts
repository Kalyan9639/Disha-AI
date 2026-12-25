import fs from 'node:fs/promises';
import { getStore } from '@/lib/db';

export async function GET(
  req: Request,
  context: { params: Promise<{ name: string }> }
) {
  const { name } = await context.params;
  const filePath = getStore().getPodcastFilePath(name);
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
