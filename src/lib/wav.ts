/**
 * Pure Node.js WAV / PCM linear16 stitcher — zero ffmpeg required.
 *
 * Bulbul v4-flash returns base64-encoded raw signed 16-bit little-endian mono PCM
 * when `output_audio_codec: "linear16"` is requested.
 */

export const DEFAULT_SAMPLE_RATE = 22050;
const CHANNELS = 1;
const BITS_PER_SAMPLE = 16;
const BYTES_PER_SAMPLE = BITS_PER_SAMPLE / 8;

/**
 * Wraps raw PCM bytes (linear16, mono) in a standard 44-byte RIFF/WAVE header.
 */
export function buildWavHeader(
  pcmByteLength: number,
  sampleRate: number = DEFAULT_SAMPLE_RATE
): Buffer {
  const byteRate = sampleRate * CHANNELS * BYTES_PER_SAMPLE;
  const blockAlign = CHANNELS * BYTES_PER_SAMPLE;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmByteLength, 4);
  header.write('WAVE', 8);

  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM subchunk size
  header.writeUInt16LE(1, 20); // AudioFormat = 1 (PCM)
  header.writeUInt16LE(CHANNELS, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(BITS_PER_SAMPLE, 34);

  header.write('data', 36);
  header.writeUInt32LE(pcmByteLength, 40);

  return header;
}

/**
 * Strips a 44-byte RIFF/WAVE header if a buffer happens to include one.
 */
function stripWavHeaderIfPresent(buf: Buffer): Buffer {
  if (
    buf.length >= 44 &&
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WAVE'
  ) {
    // Search for the `data` chunk safely
    let offset = 12;
    while (offset + 8 <= buf.length) {
      const chunkId = buf.toString('ascii', offset, offset + 4);
      const chunkSize = buf.readUInt32LE(offset + 4);
      if (chunkId === 'data') {
        const start = offset + 8;
        const end = Math.min(start + chunkSize, buf.length);
        return buf.subarray(start, end);
      }
      offset += 8 + chunkSize;
    }
    return buf.subarray(44);
  }
  return buf;
}

/**
 * Generates an even-length silent PCM pause buffer.
 */
export function createSilencePcm(
  durationMs: number,
  sampleRate: number = DEFAULT_SAMPLE_RATE
): Buffer {
  const samples = Math.floor((sampleRate * durationMs) / 1000);
  return Buffer.alloc(samples * BYTES_PER_SAMPLE);
}

/**
 * Concatenates multiple raw linear16 PCM (or WAV) chunks with short silence gaps
 * into a single valid WAV file buffer plus its exact duration in seconds.
 */
export function stitchPcmChunksToWav(
  chunks: Buffer[],
  options?: { sampleRate?: number; gapMs?: number }
): { wav: Buffer; durationSeconds: number; pcmByteLength: number } {
  const sampleRate = options?.sampleRate ?? DEFAULT_SAMPLE_RATE;
  const gapMs = options?.gapMs ?? 200;

  if (chunks.length === 0) {
    throw new Error('Cannot stitch empty audio chunk array');
  }

  const normalized = chunks.map((chunk) => {
    const raw = stripWavHeaderIfPresent(chunk);
    // Keep 16-bit sample alignment
    return raw.length % 2 === 1 ? raw.subarray(0, raw.length - 1) : raw;
  });

  const silence = gapMs > 0 ? createSilencePcm(gapMs, sampleRate) : Buffer.alloc(0);
  const parts: Buffer[] = [];

  for (let i = 0; i < normalized.length; i++) {
    parts.push(normalized[i]);
    if (i < normalized.length - 1 && silence.length > 0) {
      parts.push(silence);
    }
  }

  const pcmBody = Buffer.concat(parts);
  const header = buildWavHeader(pcmBody.length, sampleRate);
  const wav = Buffer.concat([header, pcmBody]);
  const durationSeconds = Math.max(1, Math.round(pcmBody.length / (sampleRate * BYTES_PER_SAMPLE)));

  return { wav, durationSeconds, pcmByteLength: pcmBody.length };
}
