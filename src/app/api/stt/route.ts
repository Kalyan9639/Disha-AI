import { NextResponse } from 'next/server';
import { transcribeWithSaaras } from '@/lib/sarvam';
import { getLanguageConfig } from '@/lib/languages';

export const maxDuration = 60;

const MAX_AUDIO_BYTES = 4 * 1024 * 1024; // 4 MB cap

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');
    const langKey = String(formData.get('languageCode') ?? 'auto');

    if (!(file instanceof Blob) || file.size === 0) {
      return NextResponse.json({ error: 'Please record or attach an audio clip.' }, { status: 400 });
    }

    if (file.size > MAX_AUDIO_BYTES) {
      return NextResponse.json(
        { error: 'Audio clip is too large (keep recordings under 28 seconds / 4 MB).' },
        { status: 413 }
      );
    }

    const languageCode = langKey === 'auto' ? 'auto' : getLanguageConfig(langKey).sarvamCode;
    const filename = file instanceof File && file.name ? file.name : 'recording.webm';

    const result = await transcribeWithSaaras({
      audioBlob: file,
      filename,
      languageCode,
      mode: 'codemix',
    });

    if (!result.transcript) {
      return NextResponse.json(
        { error: 'Could not catch clear speech. Please speak slightly louder and try again.' },
        { status: 422 }
      );
    }

    return NextResponse.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Transcription failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
