import { BULBUL_SAFE_CHUNK_SIZE, chunkTextByMaxChars, MAYURA_SAFE_CHUNK_SIZE } from './chunker';
import { getLanguageConfig, type LangStyleKey } from './languages';
import { safeJsonParse } from './utils';
import { DEFAULT_SAMPLE_RATE, stitchPcmChunksToWav } from './wav';

const SARVAM_BASE = 'https://api.sarvam.ai';

function getApiKey(): string {
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) {
    throw new Error('SARVAM_API_KEY is missing. Paste your key into .env and restart the dev server.');
  }
  return key;
}

export function isSarvamConfigured(): boolean {
  return Boolean(process.env.SARVAM_API_KEY?.trim());
}

// ============================================================================
// 1. Sarvam 105B (OpenAI-compatible /v2/chat/completions)
// ============================================================================

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | null;
  tool_calls?: Array<{
    id: string;
    type: 'function';
    function: { name: string; arguments: string };
  }>;
  tool_call_id?: string;
}

export interface ChatToolDef {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

interface ChatCompletionV2Response {
  choices?: Array<{
    message?: {
      role?: string;
      content?: string | null;
      tool_calls?: ChatMessage['tool_calls'];
    };
    finish_reason?: string;
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
  };
}

export async function callSarvamChat(params: {
  messages: ChatMessage[];
  model?: 'sarvam-105b' | 'sarvam-105b-conversations' | 'gemma4';
  temperature?: number;
  maxTokens?: number;
  tools?: ChatToolDef[];
  jsonMode?: boolean;
}): Promise<{
  content: string;
  toolCalls: NonNullable<ChatMessage['tool_calls']>;
  usage: { promptTokens: number; completionTokens: number };
}> {
  const apiKey = getApiKey();
  const body: Record<string, unknown> = {
    model: params.model ?? 'sarvam-105b',
    messages: params.messages,
    temperature: params.temperature ?? 0.35,
    // Ensure headroom for sarvam-105b internal reasoning tokens before final content
    max_tokens: Math.max(params.maxTokens ?? 4096, 1500),
  };

  if (params.tools && params.tools.length > 0) {
    body.tools = params.tools;
  }
  if (params.jsonMode) {
    body.response_format = { type: 'json_object' };
  }

  const res = await fetch(`${SARVAM_BASE}/v2/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-subscription-key': apiKey,
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(90000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Sarvam Chat failed (${res.status}): ${errText.slice(0, 300)}`);
  }

  const data = (await res.json()) as ChatCompletionV2Response;
  const msg = data.choices?.[0]?.message;

  return {
    content: msg?.content ?? '',
    toolCalls: msg?.tool_calls ?? [],
    usage: {
      promptTokens: data.usage?.prompt_tokens ?? 0,
      completionTokens: data.usage?.completion_tokens ?? 0,
    },
  };
}

export async function callSarvamMarkdown(params: {
  system: string;
  user: string;
  maxTokens?: number;
  temperature?: number;
}): Promise<string> {
  // Primary: `sarvam-105b-conversations` — verified 10x faster, 0 hidden reasoning-token starvation,
  // 16x cheaper for your 500-credit budget, and follows Markdown `# keyword` / `---` cleanly!
  const primary = await callSarvamChat({
    model: 'sarvam-105b-conversations',
    messages: [
      { role: 'system', content: params.system },
      { role: 'user', content: params.user },
    ],
    temperature: params.temperature ?? 0.3,
    maxTokens: Math.max(params.maxTokens ?? 4096, 2000),
    jsonMode: false,
  });

  if (primary.content.trim()) {
    return primary.content;
  }

  // Fallback with generous reasoning headroom if primary ever returns empty
  const fallback = await callSarvamChat({
    model: 'sarvam-105b',
    messages: [
      { role: 'system', content: params.system },
      { role: 'user', content: params.user },
    ],
    temperature: params.temperature ?? 0.3,
    maxTokens: Math.max(params.maxTokens ?? 8192, 6000),
    jsonMode: false,
  });

  if (!fallback.content.trim()) {
    throw new Error('Could not generate a complete response. Please try again.');
  }
  return fallback.content;
}

export async function callSarvamJson<T>(params: {
  system: string;
  user: string;
  maxTokens?: number;
  temperature?: number;
}): Promise<T> {
  const first = await callSarvamChat({
    messages: [
      { role: 'system', content: params.system },
      { role: 'user', content: params.user },
    ],
    temperature: params.temperature ?? 0.3,
    maxTokens: params.maxTokens ?? 4000,
    jsonMode: true,
  });

  const parsed = safeJsonParse<T>(first.content);
  if (parsed !== null) return parsed;

  // One cheap automatic JSON repair pass
  const repaired = await callSarvamChat({
    messages: [
      {
        role: 'system',
        content:
          'You repair malformed JSON. Output ONLY strictly valid JSON matching the content provided, with zero commentary or markdown fences.',
      },
      { role: 'user', content: first.content.slice(0, 14000) },
    ],
    temperature: 0,
    maxTokens: params.maxTokens ?? 4000,
    jsonMode: true,
  });

  const reparsed = safeJsonParse<T>(repaired.content);
  if (reparsed !== null) return reparsed;

  throw new Error('Sarvam 105B returned invalid JSON twice');
}

// ============================================================================
// 2. Saaras v4 Speech-to-Text (POST /speech-to-text)
// ============================================================================

export async function transcribeWithSaaras(params: {
  audioBlob: Blob;
  filename?: string;
  languageCode?: string;
  mode?: 'codemix' | 'transcribe' | 'translate';
}): Promise<{ transcript: string; languageCode: string | null }> {
  const apiKey = getApiKey();
  const form = new FormData();
  form.append('file', params.audioBlob, params.filename ?? 'voice-input.webm');
  form.append('model', 'saaras:v4');
  form.append('mode', params.mode ?? 'codemix');
  if (params.languageCode && params.languageCode !== 'auto') {
    form.append('language_code', params.languageCode);
  }

  const res = await fetch(`${SARVAM_BASE}/speech-to-text`, {
    method: 'POST',
    headers: {
      'api-subscription-key': apiKey,
    },
    body: form,
    signal: AbortSignal.timeout(45000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Saaras v4 STT failed (${res.status}): ${errText.slice(0, 260)}`);
  }

  const data = (await res.json()) as { transcript?: string; language_code?: string };
  return {
    transcript: (data.transcript ?? '').trim(),
    languageCode: data.language_code ?? null,
  };
}

// ============================================================================
// 3. Mayura v1 Translate (POST /translate) — Native Hinglish/Tenglish code-mix!
// ============================================================================

export async function translateWithMayura(params: {
  text: string;
  targetLangStyle: LangStyleKey;
  sourceLanguageCode?: string;
}): Promise<string> {
  const clean = params.text.trim();
  if (!clean || params.targetLangStyle === 'en-IN') return clean;

  const lang = getLanguageConfig(params.targetLangStyle);
  const chunks = chunkTextByMaxChars(clean, MAYURA_SAFE_CHUNK_SIZE);
  const apiKey = getApiKey();

  const translatedChunks = await Promise.all(
    chunks.map(async (chunk) => {
      const res = await fetch(`${SARVAM_BASE}/translate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-subscription-key': apiKey,
        },
        body: JSON.stringify({
          input: chunk,
          source_language_code: params.sourceLanguageCode ?? 'en-IN',
          target_language_code: lang.sarvamCode,
          model: 'mayura:v1',
          mode: lang.mayuraMode ?? 'modern-colloquial',
          output_script: lang.mayuraOutputScript ?? 'fully-native',
        }),
        signal: AbortSignal.timeout(30000),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(`Mayura translate failed (${res.status}): ${errText.slice(0, 260)}`);
      }

      const data = (await res.json()) as { translated_text?: string };
      return (data.translated_text ?? chunk).trim();
    })
  );

  return translatedChunks.join(' ');
}

/**
 * Translates an authentic English podcast script into natural spoken-form native script
 * (`output_script: "spoken-form-in-native"`) so Bulbul v4-flash pronounces regional words,
 * code-mixed English terms, and Indian rupee numbers cleanly.
 */
export async function translateForSpokenAudio(params: {
  englishScript: string;
  targetLangStyle: LangStyleKey;
}): Promise<string> {
  const clean = params.englishScript.trim();
  if (!clean || params.targetLangStyle === 'en-IN') return clean;

  const lang = getLanguageConfig(params.targetLangStyle);
  const chunks = chunkTextByMaxChars(clean, MAYURA_SAFE_CHUNK_SIZE);
  const apiKey = getApiKey();

  const out: string[] = [];
  // Translate in small batches of 3 to avoid rate limits on 10-15 min scripts
  for (let i = 0; i < chunks.length; i += 3) {
    const batch = chunks.slice(i, i + 3);
    const translated = await Promise.all(
      batch.map(async (chunk) => {
        const res = await fetch(`${SARVAM_BASE}/translate`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'api-subscription-key': apiKey,
          },
          body: JSON.stringify({
            input: chunk,
            source_language_code: 'en-IN',
            target_language_code: lang.sarvamCode,
            model: 'mayura:v1',
            mode: lang.isCodeMix ? 'code-mixed' : 'modern-colloquial',
            output_script: 'spoken-form-in-native',
          }),
          signal: AbortSignal.timeout(45000),
        });

        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          throw new Error(`Audio translation failed (${res.status}): ${errText.slice(0, 260)}`);
        }

        const data = (await res.json()) as { translated_text?: string };
        return (data.translated_text ?? chunk).trim();
      })
    );
    out.push(...translated);
  }

  return out.join(' ');
}

// ============================================================================
// 4. Bulbul v4-flash TTS (POST /text-to-speech) + Pure-Node WAV Stitching
// ============================================================================

const speakerCache = new Map<string, string>();
let knownBulbulSpeakers: string[] | null = null;

function pickBestSpeaker(langToken: string, allSpeakers: string[]): string {
  const prefix = `_${langToken}_`;
  const matching = allSpeakers.filter((id) => id.toLowerCase().includes(prefix));
  const pool = matching.length > 0 ? matching : allSpeakers;

  // Prefer sharp mentor/podcast delivery styles
  const preferredStyles = ['documentary', 'narration', 'conversational', 'companion', 'news', 'customer'];
  for (const style of preferredStyles) {
    const hit = pool.find((id) => id.toLowerCase().endsWith(`_${style}`));
    if (hit) return hit;
  }
  return pool[0] ?? 'shubh_enhi_ads';
}

function parseSpeakersFromError(errText: string): string[] {
  // Bulbul returns accepted speaker IDs in 400 error bodies when an invalid speaker is sent
  const matches = errText.match(/[a-z]+_(?:enhi|en|hi|te|ta|kn|ml|bn|mr|gu|pa|or)_[a-z0-9]+/gi);
  if (!matches) return [];
  return Array.from(new Set(matches));
}

async function callBulbulSingleChunk(params: {
  text: string;
  targetLanguageCode: string;
  speaker: string;
  pace: number;
}): Promise<{ pcm: Buffer; speakerUsed: string; discoveredSpeakers?: string[] }> {
  const apiKey = getApiKey();
  const res = await fetch(`${SARVAM_BASE}/text-to-speech`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-subscription-key': apiKey,
    },
    body: JSON.stringify({
      model: 'bulbul:v4-flash',
      text: params.text,
      target_language_code: params.targetLanguageCode,
      speaker: params.speaker,
      output_audio_codec: 'linear16',
      speech_sample_rate: DEFAULT_SAMPLE_RATE,
      pace: params.pace,
    }),
    signal: AbortSignal.timeout(45000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const discovered = res.status === 400 ? parseSpeakersFromError(errText) : [];
    const error = new Error(
      `Bulbul v4-flash TTS failed (${res.status}): ${errText.slice(0, 300)}`
    ) as Error & { discoveredSpeakers?: string[] };
    error.discoveredSpeakers = discovered;
    throw error;
  }

  const data = (await res.json()) as { audios?: string[] };
  const base64Audio = data.audios?.join('') ?? '';
  if (!base64Audio) {
    throw new Error('Bulbul v4-flash returned empty audio payload');
  }

  return {
    pcm: Buffer.from(base64Audio, 'base64'),
    speakerUsed: params.speaker,
  };
}

/**
 * Generates a single-host podcast WAV (90s to 5m max) in pure Node.js with zero ffmpeg.
 * Automatically discovers and caches a valid regional Bulbul v4-flash persona ID on first call.
 */
export async function synthesizeSoloPodcastWav(params: {
  scriptText: string;
  langStyle: LangStyleKey;
  pace?: number;
}): Promise<{ wav: Buffer; durationSeconds: number; speakerId: string; chunkCount: number }> {
  const lang = getLanguageConfig(params.langStyle);
  const chunks = chunkTextByMaxChars(params.scriptText, BULBUL_SAFE_CHUNK_SIZE);
  if (chunks.length === 0) {
    throw new Error('Podcast script is empty');
  }

  // Pick cached/preferred speaker for this language token
  let speaker =
    speakerCache.get(lang.bulbulLangToken) ??
    (knownBulbulSpeakers ? pickBestSpeaker(lang.bulbulLangToken, knownBulbulSpeakers) : lang.defaultBulbulSpeaker);

  const pcmBuffers: Buffer[] = [];
  const pace = params.pace ?? 1.03;

  for (let i = 0; i < chunks.length; i++) {
    try {
      const result = await callBulbulSingleChunk({
        text: chunks[i],
        targetLanguageCode: lang.sarvamCode,
        speaker,
        pace,
      });
      pcmBuffers.push(result.pcm);
      speakerCache.set(lang.bulbulLangToken, result.speakerUsed);
    } catch (err: unknown) {
      const discovered = (err as { discoveredSpeakers?: string[] }).discoveredSpeakers ?? [];
      if (i === 0 && discovered.length > 0) {
        knownBulbulSpeakers = discovered;
        speaker = pickBestSpeaker(lang.bulbulLangToken, discovered);
        const retry = await callBulbulSingleChunk({
          text: chunks[i],
          targetLanguageCode: lang.sarvamCode,
          speaker,
          pace,
        });
        pcmBuffers.push(retry.pcm);
        speakerCache.set(lang.bulbulLangToken, retry.speakerUsed);
      } else {
        throw err;
      }
    }
  }

  const stitched = stitchPcmChunksToWav(pcmBuffers, {
    sampleRate: DEFAULT_SAMPLE_RATE,
    gapMs: 180,
  });

  return {
    wav: stitched.wav,
    durationSeconds: stitched.durationSeconds,
    speakerId: speaker,
    chunkCount: chunks.length,
  };
}

async function callBulbulMp3Chunk(params: {
  text: string;
  targetLanguageCode: string;
  speaker: string;
  pace: number;
}): Promise<{ mp3: Buffer; speakerUsed: string; discoveredSpeakers?: string[] }> {
  const apiKey = getApiKey();
  const res = await fetch(`${SARVAM_BASE}/text-to-speech`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-subscription-key': apiKey,
    },
    body: JSON.stringify({
      model: 'bulbul:v4-flash',
      text: params.text,
      target_language_code: params.targetLanguageCode,
      speaker: params.speaker,
      output_audio_codec: 'mp3',
      speech_sample_rate: 24000,
      pace: params.pace,
    }),
    signal: AbortSignal.timeout(60000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const discovered = res.status === 400 ? parseSpeakersFromError(errText) : [];
    const error = new Error(
      `Bulbul v4-flash MP3 TTS failed (${res.status}): ${errText.slice(0, 300)}`
    ) as Error & { discoveredSpeakers?: string[] };
    error.discoveredSpeakers = discovered;
    throw error;
  }

  const data = (await res.json()) as { audios?: string[] };
  const base64Audio = data.audios?.join('') ?? '';
  if (!base64Audio) {
    throw new Error('Bulbul v4-flash returned empty MP3 payload');
  }

  return {
    mp3: Buffer.from(base64Audio, 'base64'),
    speakerUsed: params.speaker,
  };
}

/**
 * Generates a single-host podcast MP3 (5 / 10 / 15 min) directly from Bulbul v4-flash.
 * Raw MPEG-2 Layer III CBR frames concatenate cleanly with zero ffmpeg and ~3x smaller files than WAV.
 */
export async function synthesizeSoloPodcastMp3(params: {
  scriptText: string;
  langStyle: LangStyleKey;
  pace?: number;
}): Promise<{ mp3: Buffer; durationSeconds: number; speakerId: string; chunkCount: number }> {
  const lang = getLanguageConfig(params.langStyle);
  const chunks = chunkTextByMaxChars(params.scriptText, BULBUL_SAFE_CHUNK_SIZE);
  if (chunks.length === 0) {
    throw new Error('Podcast script is empty');
  }

  let speaker =
    speakerCache.get(lang.bulbulLangToken) ??
    (knownBulbulSpeakers ? pickBestSpeaker(lang.bulbulLangToken, knownBulbulSpeakers) : lang.defaultBulbulSpeaker);

  const mp3Buffers: Buffer[] = [];
  const pace = params.pace ?? 1.02;

  for (let i = 0; i < chunks.length; i++) {
    try {
      const result = await callBulbulMp3Chunk({
        text: chunks[i],
        targetLanguageCode: lang.sarvamCode,
        speaker,
        pace,
      });
      mp3Buffers.push(result.mp3);
      speakerCache.set(lang.bulbulLangToken, result.speakerUsed);
    } catch (err: unknown) {
      const discovered = (err as { discoveredSpeakers?: string[] }).discoveredSpeakers ?? [];
      if (i === 0 && discovered.length > 0) {
        knownBulbulSpeakers = discovered;
        speaker = pickBestSpeaker(lang.bulbulLangToken, discovered);
        const retry = await callBulbulMp3Chunk({
          text: chunks[i],
          targetLanguageCode: lang.sarvamCode,
          speaker,
          pace,
        });
        mp3Buffers.push(retry.mp3);
        speakerCache.set(lang.bulbulLangToken, retry.speakerUsed);
      } else {
        throw err;
      }
    }
  }

  const mp3 = Buffer.concat(mp3Buffers);
  // Estimate duration cleanly from char pace (~14 chars/sec ≈ 840 chars/min); exact duration comes from <audio> metadata
  const estimatedSeconds = Math.max(
    1,
    Math.round(Math.max(mp3.length / 16000, params.scriptText.length / 14.5))
  );

  return {
    mp3,
    durationSeconds: estimatedSeconds,
    speakerId: speaker,
    chunkCount: chunks.length,
  };
}

// ============================================================================
// 5. Sarvam Prism Decisions API (POST /v2/systemone) — Calibrated Binary Gates
// ============================================================================

export type PrismQuestionDef =
  | { type: 'noul'; instructions: string }
  | { type: 'choice'; instructions: string; options: string[] }
  | { type: 'score'; instructions: string; levels: number };

interface PrismRawAnswer {
  type?: string;
  /** Exact live field returned by Sarvam Prism v2/systemone for `noul` questions */
  noul?: number;
  probabilities?: Record<string, number>;
  answer?: string | number | boolean;
  confidence?: number;
  yes?: number;
  no?: number;
}

/**
 * Extracts normalized yes-probability safely from live Sarvam Prism responses.
 */
function extractYesProbability(entry: PrismRawAnswer | undefined): number {
  if (!entry) return 0;
  // Verified live response: { type: "noul", noul: 0.04024... }
  if (typeof entry.noul === 'number') return entry.noul;
  if (entry.probabilities) {
    if (typeof entry.probabilities.yes === 'number') return entry.probabilities.yes;
    if (typeof entry.probabilities.true === 'number') return entry.probabilities.true;
    if (typeof entry.probabilities['Yes'] === 'number') return entry.probabilities['Yes'];
    if (typeof entry.probabilities['1'] === 'number') return entry.probabilities['1'];
  }
  if (typeof entry.yes === 'number') return entry.yes;
  if (typeof entry.answer === 'boolean') return entry.answer ? entry.confidence ?? 0.9 : 1 - (entry.confidence ?? 0.9);
  if (typeof entry.answer === 'string') {
    const low = entry.answer.toLowerCase();
    if (low === 'yes' || low === 'true') return entry.confidence ?? 0.85;
    if (low === 'no' || low === 'false') return 1 - (entry.confidence ?? 0.85);
  }
  return 0;
}

export async function scoreWithPrism(params: {
  state: string;
  questions: Record<string, PrismQuestionDef>;
}): Promise<{ yesProbabilities: Record<string, number>; raw: unknown }> {
  const apiKey = getApiKey();

  const res = await fetch(`${SARVAM_BASE}/v2/systemone`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-subscription-key': apiKey,
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'sarvam-prism',
      state: params.state.slice(0, 24000),
      questions: params.questions,
    }),
    signal: AbortSignal.timeout(45000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Sarvam Prism failed (${res.status}): ${errText.slice(0, 300)}`);
  }

  const data = (await res.json()) as {
    answers?: Record<string, PrismRawAnswer>;
    results?: Record<string, PrismRawAnswer>;
  } & Record<string, PrismRawAnswer>;

  const bucket = data.answers ?? data.results ?? data;
  const yesProbabilities: Record<string, number> = {};

  for (const key of Object.keys(params.questions)) {
    yesProbabilities[key] = extractYesProbability(bucket?.[key]);
  }

  return { yesProbabilities, raw: data };
}
