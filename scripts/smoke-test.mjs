/**
 * Minimal live smoke test for Sarvam AI + Tavily.
 * Loads `.env` directly and spends < ~₹0.30 total across all APIs.
 * Run with: npm run smoke
 */
import fs from 'node:fs';
import path from 'node:path';

function loadEnv() {
  const envPath = path.join(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!process.env[key] && val) process.env[key] = val;
  }
}

loadEnv();

const SARVAM_KEY = process.env.SARVAM_API_KEY?.trim();
const TAVILY_KEY = process.env.TAVILY_API_KEY?.trim();

async function check(name, fn) {
  const t0 = Date.now();
  try {
    const detail = await fn();
    console.log(`PASS  [${Date.now() - t0}ms] ${name} -> ${detail}`);
  } catch (err) {
    console.log(`FAIL  [${Date.now() - t0}ms] ${name} -> ${err.message}`);
  }
}

async function main() {
  console.log('--- SelfBuilt Live API Smoke Test ---');

  await check('Tavily live search (1 credit)', async () => {
    if (!TAVILY_KEY) throw new Error('TAVILY_API_KEY not set');
    const res = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: TAVILY_KEY,
        query: 'India freelance B2B income range monthly 2026',
        search_depth: 'basic',
        max_results: 2,
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return `${data.results?.length ?? 0} results (first: ${data.results?.[0]?.url ?? 'none'})`;
  });

  if (!SARVAM_KEY) {
    console.log('SKIP  Sarvam checks -> Paste SARVAM_API_KEY into .env and re-run `npm run smoke`.');
    return;
  }

  await check('Sarvam 105B (/v2/chat/completions)', async () => {
    const res = await fetch('https://api.sarvam.ai/v2/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-subscription-key': SARVAM_KEY,
      },
      body: JSON.stringify({
        model: 'sarvam-105b',
        messages: [{ role: 'user', content: 'Reply with only the single word: OK' }],
        max_tokens: 600,
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 150)}`);
    const data = await res.json();
    return `"${data.choices?.[0]?.message?.content?.trim()}"`;
  });

  await check('Mayura v1 Hinglish Roman code-mix (/translate)', async () => {
    const res = await fetch('https://api.sarvam.ai/translate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-subscription-key': SARVAM_KEY,
      },
      body: JSON.stringify({
        input: 'Do not cut your price when a client pushes back.',
        source_language_code: 'en-IN',
        target_language_code: 'hi-IN',
        model: 'mayura:v1',
        mode: 'code-mixed',
        output_script: 'roman',
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 150)}`);
    const data = await res.json();
    return `"${data.translated_text}"`;
  });

  await check('Bulbul v4-flash TTS linear16 (/text-to-speech)', async () => {
    const res = await fetch('https://api.sarvam.ai/text-to-speech', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-subscription-key': SARVAM_KEY,
      },
      body: JSON.stringify({
        model: 'bulbul:v4-flash',
        text: 'नमस्ते, welcome to SelfBuilt.',
        target_language_code: 'hi-IN',
        speaker: 'shubh_enhi_companion',
        output_audio_codec: 'linear16',
        speech_sample_rate: 22050,
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 250)}`);
    const data = await res.json();
    const b64 = data.audios?.join('') ?? '';
    const bytes = Buffer.from(b64, 'base64').length;
    return `${bytes} PCM bytes (~${(bytes / 44100).toFixed(1)}s)`;
  });

  await check('Sarvam Prism Decisions API (/v2/systemone)', async () => {
    const res = await fetch('https://api.sarvam.ai/v2/systemone', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-subscription-key': SARVAM_KEY,
      },
      body: JSON.stringify({
        model: 'sarvam-prism',
        state: 'Task: Pitch your design service. User reply: asdfghjkl 123',
        questions: {
          relevant: {
            type: 'noul',
            instructions: 'Is this a genuine attempt at pitching a design service?',
          },
        },
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const data = await res.json();
    return JSON.stringify(data).slice(0, 160);
  });
}

main();
