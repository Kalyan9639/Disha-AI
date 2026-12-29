/**
 * Browser-safe PCM WAV encoder & resampler for Sarvam Saaras v4 STT.
 *
 * Browsers record mic audio as `audio/webm;codecs=opus` (or `audio/mp4` / `audio/ogg`),
 * which Sarvam's REST `/speech-to-text` endpoint rejects with HTTP 400.
 * Converting locally via Web Audio API to 16 kHz mono 16-bit PCM WAV produces
 * Sarvam's recommended format (~32 KB/s) with zero server-side ffmpeg.
 */

export const STT_SAMPLE_RATE = 16000;
const CHANNELS = 1;
const BITS_PER_SAMPLE = 16;
const BYTES_PER_SAMPLE = BITS_PER_SAMPLE / 8;

/**
 * Downmixes multi-channel Float32 PCM to mono and resamples to `targetSampleRate`.
 * Uses box averaging when downsampling to avoid speech aliasing, and linear
 * interpolation when upsampling.
 */
export function mixAndResampleToMono(
  channels: readonly Float32Array[],
  sourceSampleRate: number,
  targetSampleRate: number = STT_SAMPLE_RATE
): Float32Array {
  if (channels.length === 0) {
    return new Float32Array(0);
  }
  const sourceLength = channels[0].length;
  if (sourceLength === 0 || sourceSampleRate <= 0 || targetSampleRate <= 0) {
    return new Float32Array(0);
  }

  const mono = new Float32Array(sourceLength);
  if (channels.length === 1) {
    mono.set(channels[0]);
  } else {
    const channelCount = channels.length;
    for (let i = 0; i < sourceLength; i++) {
      let sum = 0;
      for (let c = 0; c < channelCount; c++) {
        sum += channels[c][i] ?? 0;
      }
      mono[i] = sum / channelCount;
    }
  }

  if (sourceSampleRate === targetSampleRate) {
    return mono;
  }

  const ratio = sourceSampleRate / targetSampleRate;
  const outputLength = Math.max(1, Math.round(sourceLength / ratio));
  const out = new Float32Array(outputLength);

  if (ratio > 1) {
    // Downsampling: average each source window to reduce high-frequency aliasing.
    let offsetBuffer = 0;
    for (let i = 0; i < outputLength; i++) {
      const nextOffset = Math.min(sourceLength, Math.round((i + 1) * ratio));
      let accum = 0;
      let count = 0;
      for (let j = offsetBuffer; j < nextOffset; j++) {
        accum += mono[j];
        count++;
      }
      out[i] = count > 0 ? accum / count : mono[Math.min(offsetBuffer, sourceLength - 1)];
      offsetBuffer = nextOffset;
    }
  } else {
    // Upsampling: linear interpolation.
    for (let i = 0; i < outputLength; i++) {
      const pos = i * ratio;
      const idx = Math.floor(pos);
      const nextIdx = Math.min(idx + 1, sourceLength - 1);
      const frac = pos - idx;
      out[i] = mono[idx] + (mono[nextIdx] - mono[idx]) * frac;
    }
  }

  return out;
}

/**
 * Encodes mono Float32 samples (expected range [-1, 1]) into a standard
 * 44-byte RIFF/WAVE header + signed 16-bit little-endian PCM payload.
 */
export function encodeMonoFloat32ToWav(
  samples: Float32Array,
  sampleRate: number = STT_SAMPLE_RATE
): ArrayBuffer {
  const dataByteLength = samples.length * BYTES_PER_SAMPLE;
  const buffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  const byteRate = sampleRate * CHANNELS * BYTES_PER_SAMPLE;
  const blockAlign = CHANNELS * BYTES_PER_SAMPLE;

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeAscii(8, 'WAVE');

  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM subchunk size
  view.setUint16(20, 1, true); // AudioFormat = 1 (PCM)
  view.setUint16(22, CHANNELS, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, BITS_PER_SAMPLE, true);

  writeAscii(36, 'data');
  view.setUint32(40, dataByteLength, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    const int16 = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff);
    view.setInt16(offset, int16, true);
    offset += BYTES_PER_SAMPLE;
  }

  return buffer;
}

/**
 * Decodes a browser-recorded audio Blob using Web Audio API and returns a
 * 16 kHz mono 16-bit PCM WAV Blob (`audio/wav`).
 */
export async function convertAudioBlobToWav(
  blob: Blob,
  targetSampleRate: number = STT_SAMPLE_RATE
): Promise<Blob> {
  const AudioCtx =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  if (!AudioCtx) {
    throw new Error('Audio conversion is not supported in this browser.');
  }

  const audioCtx = new AudioCtx();
  try {
    const arrayBuffer = await blob.arrayBuffer();
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
    const channels: Float32Array[] = [];
    for (let c = 0; c < audioBuffer.numberOfChannels; c++) {
      channels.push(audioBuffer.getChannelData(c));
    }
    const monoSamples = mixAndResampleToMono(channels, audioBuffer.sampleRate, targetSampleRate);
    if (monoSamples.length === 0) {
      throw new Error('Recorded audio was empty. Please try again.');
    }
    const wavBuffer = encodeMonoFloat32ToWav(monoSamples, targetSampleRate);
    return new Blob([wavBuffer], { type: 'audio/wav' });
  } finally {
    await audioCtx.close().catch(() => {});
  }
}
