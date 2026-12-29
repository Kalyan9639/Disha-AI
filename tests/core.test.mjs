import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { chunkTextByMaxChars, MAYURA_SAFE_CHUNK_SIZE } from '../src/lib/chunker.ts';
import { LocalJsonStore } from '../src/lib/db/local-store.ts';
import {
  parseIntList,
  parseListField,
  parseMarkdownKV,
  parseMarkdownRecords,
} from '../src/lib/md-parser.ts';
import {
  checkCopyPasteOverlap,
  computePrismRubricOutcome,
  filterGroundedSources,
  isOutdatedCommodityPath,
} from '../src/lib/schemas.ts';
import { buildWavHeader, DEFAULT_SAMPLE_RATE, stitchPcmChunksToWav } from '../src/lib/wav.ts';
import {
  encodeMonoFloat32ToWav,
  mixAndResampleToMono,
  STT_SAMPLE_RATE,
} from '../src/lib/wav-client.ts';

test('wav.ts builds a valid RIFF/WAVE header and stitches multiple PCM chunks', () => {
  const oneSecondBytes = DEFAULT_SAMPLE_RATE * 2;
  const chunkA = Buffer.alloc(oneSecondBytes, 1);
  const chunkB = Buffer.alloc(oneSecondBytes, 2);
  const { wav, durationSeconds, pcmByteLength } = stitchPcmChunksToWav([chunkA, chunkB], {
    sampleRate: DEFAULT_SAMPLE_RATE,
    gapMs: 200,
  });

  assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wav.toString('ascii', 8, 12), 'WAVE');
  assert.equal(wav.toString('ascii', 36, 40), 'data');
  assert.equal(wav.readUInt32LE(40), pcmByteLength);
  assert.equal(wav.readUInt32LE(4), 36 + pcmByteLength);
  assert.equal(durationSeconds, 2);
  assert.equal(buildWavHeader(100, DEFAULT_SAMPLE_RATE).length, 44);
});

test('chunker.ts keeps every chunk within Mayura safe limit and preserves text', () => {
  const sample = Array.from(
    { length: 28 },
    (_, i) => `Sentence number ${i + 1} explains how Indian freelancers hold their price confidently without discounting.`
  ).join(' ');

  const chunks = chunkTextByMaxChars(sample, MAYURA_SAFE_CHUNK_SIZE);
  assert.ok(chunks.length >= 3);
  for (const chunk of chunks) {
    assert.ok(chunk.length <= MAYURA_SAFE_CHUNK_SIZE, `Chunk exceeded max: ${chunk.length}`);
  }
  assert.equal(chunks.join(' '), sample);
});

test('schemas.ts enforces deterministic anti-sycophancy Prism pass/fail rules', () => {
  const rubric = [
    { key: 'c1', label: 'Outcome Framing', question: 'Ties price to client ROI?' },
    { key: 'c2', label: 'Held Price', question: 'Refused to cut rate blindly?' },
    { key: 'c3', label: 'Next Step', question: 'Clear CTA?' },
    { key: 'c4', label: 'Human Tone', question: 'Confident human voice?' },
  ];

  // Gibberish fails relevance gate immediately
  const gibberish = computePrismRubricOutcome(0.18, rubric, {
    c1: 0.9,
    c2: 0.9,
    c3: 0.9,
    c4: 0.9,
  });
  assert.equal(gibberish.overallPassed, false);
  assert.equal(gibberish.relevancePassed, false);
  assert.ok(gibberish.scorePercent < 20);

  // Only 2/4 passing criteria fails (needs ceil(4 * 0.75) = 3)
  const partial = computePrismRubricOutcome(0.95, rubric, {
    c1: 0.85,
    c2: 0.25,
    c3: 0.8,
    c4: 0.4,
  });
  assert.equal(partial.overallPassed, false);

  // 3/4 passing criteria with strong relevance passes
  const strong = computePrismRubricOutcome(0.92, rubric, {
    c1: 0.88,
    c2: 0.79,
    c3: 0.81,
    c4: 0.45,
  });
  assert.equal(strong.overallPassed, true);
  assert.ok(strong.scorePercent >= 70);
});

test('filterGroundedSources drops hallucinated URLs not returned by Tavily', () => {
  const allowed = new Set(['https://example.com/real-report']);
  const filtered = filterGroundedSources(
    [
      { title: 'Real', url: 'https://example.com/real-report', snippet: 'Verified' },
      { title: 'Fake', url: 'https://madeup.invalid/fake', snippet: 'Hallucinated' },
    ],
    allowed
  );
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].title, 'Real');
});

test('isOutdatedCommodityPath blocks AI-displaced commodity roles and fellowships while keeping 2026 paths', () => {
  assert.equal(isOutdatedCommodityPath('Copywriting Service Business'), true);
  assert.equal(isOutdatedCommodityPath('SEO Content Writing'), true);
  assert.equal(isOutdatedCommodityPath('Manual Data Entry Clerk'), true);
  assert.equal(isOutdatedCommodityPath('Investigative Journalism Fellowship'), true);
  assert.equal(isOutdatedCommodityPath('General Freelance Work'), true);

  assert.equal(isOutdatedCommodityPath('SME AI Workflow & Operations Partner'), false);
  assert.equal(isOutdatedCommodityPath('Fractional B2B Outbound & Deal-Closing Partner'), false);
  assert.equal(isOutdatedCommodityPath('Executive Positioning & Customer Research Strategist'), false);
});

test('checkCopyPasteOverlap catches copied ideal benchmarks while passing original user attempts', () => {
  const benchmark =
    'At ₹15k I can deliver 4 founder videos per month instead of the full 12-video growth package at ₹30k. Which scope fits your Q1 priority better?';

  const copied = checkCopyPasteOverlap(benchmark, [benchmark]);
  assert.equal(copied.isCopied, true);

  const original = checkCopyPasteOverlap(
    'We cannot do the full automation rollout at ₹15k, but we can automate your lead capture first for ₹15k and expand next month. Want to start there?',
    [benchmark]
  );
  assert.equal(original.isCopied, false);
});

test('md-parser.ts parses single and multi-record Markdown blocks resiliently', () => {
  const single = `#headline
Hold your price calmly
---
#core_mental_model
Line one with "quotes" and ₹30,000.
Line two continues cleanly.
---
#action_playbook
- Audit the client goal
- Quote outcome, not hours
---
#source_ids
[1], 3, 3`;
  const kv = parseMarkdownKV(single);
  assert.equal(kv.headline, 'Hold your price calmly');
  assert.ok(kv.core_mental_model.includes('₹30,000'));
  assert.deepEqual(parseListField(kv.action_playbook), [
    'Audit the client goal',
    'Quote outcome, not hours',
  ]);
  assert.deepEqual(parseIntList(kv.source_ids), [1, 3]);

  const multi = `===
# title
SME Workflow Partner
---
# soft_skills
Discovery calls | Scope control | Pricing defense
===
# title
Fractional B2B Closing Partner
---
# soft_skills
Objection handling | Deal closing`;
  const recs = parseMarkdownRecords(multi, 'title');
  assert.equal(recs.length, 2);
  assert.equal(recs[0].title, 'SME Workflow Partner');
  assert.deepEqual(parseListField(recs[0].soft_skills), [
    'Discovery calls',
    'Scope control',
    'Pricing defense',
  ]);
});

test('LocalJsonStore persists multi-journey, multi-path caching, and ordered thread comments', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'selfbuilt-test-'));
  try {
    const store = new LocalJsonStore(tmpDir);
    const journey = await store.createJourney({
      userId: 'user_test_1',
      goalText: 'No 9-to-5, strong monthly income',
      preferredLang: 'en-IN',
      paths: [
        {
          id: 'p1',
          title: 'B2B Ghostwriting',
          category: 'freelance',
          tagline: 'Write for founders',
          summary: 'Write LinkedIn and newsletter content for startup founders.',
          incomeRangeInr: { earlyMonths: '₹25k-₹45k', established: '₹1L-₹2.5L' },
          rampUpMonths: '3-6',
          startupCapitalInr: '₹0',
          freedomScore: 9,
          incomeSpeedScore: 7,
          stabilityScore: 6,
          rejectionToughness: 7,
          workStyle: 'self_reliant',
          dayInLife: 'Research, founder interviews, drafts.',
          topSoftSkills: ['Cold pitching', 'Interviewing'],
          biggestTrap: 'Undercharging per post.',
          sources: [],
        },
      ],
      activePathId: 'p1',
    });

    const roadmap = await store.createRoadmap({
      journeyId: journey.id,
      userId: 'user_test_1',
      pathId: 'p1',
      pathTitle: 'B2B Ghostwriting',
      summary: 'Soft-skill-first path.',
      softSkillRatio: 70,
      modules: [
        {
          skillSlug: 'cold-dm',
          order: 1,
          title: 'Cold Pitching Founders',
          focusTag: 'soft_skill',
          moduleType: 'milestone',
          estimatedMinutes: 25,
          whyItMatters: 'Clients never find you silently.',
          outcome: 'Send 10 clear DMs.',
        },
      ],
    });

    const note = await store.createNote({
      roadmapId: roadmap.id,
      userId: 'user_test_1',
      skillSlug: 'cold-dm',
      moduleType: 'milestone',
      baseLang: 'en-IN',
      note: {
        headline: 'Lead with proof',
        coreMentalModel: 'Stop pitching yourself. Pitch the problem.',
        bluntCritique: 'Most beginners send five-paragraph resumes.',
        indianExamples: [
          { scenario: 'D2C founder', rookieMove: 'Hi sir need work', proMove: 'Spotted drop-off in checkout' },
          { scenario: 'SaaS CEO', rookieMove: 'I am passionate', proMove: 'Rewrote 1 LinkedIn hook' },
        ],
        actionPlaybook: ['Pick 10 founders', 'Write 3-line insight', 'Ask 1 yes/no question'],
      },
      assessment: null,
      completed: false,
      selfCheckState: [],
    });

    await store.addComment({
      noteId: note.id,
      userId: 'user_test_1',
      authorRole: 'user',
      commentKind: 'question',
      inputMode: 'text',
      body: 'Should I attach pricing in the first DM?',
      rubric: null,
    });

    await store.addComment({
      noteId: note.id,
      userId: 'user_test_1',
      authorRole: 'ai_mentor',
      commentKind: 'reply',
      inputMode: 'text',
      body: 'No. First confirm the problem exists, then share a scoped offer.',
      rubric: null,
    });

    const comments = await store.listComments(note.id);
    assert.equal(comments.length, 2);
    assert.equal(comments[0].authorRole, 'user');
    assert.equal(comments[1].authorRole, 'ai_mentor');

    // Save & read editable Gemma 4 podcast draft before audio synthesis
    const draft = await store.savePodcastDraft({
      noteId: note.id,
      langStyle: 'en-IN',
      durationMinutes: 10,
      scriptText: 'Think about the last time someone asked for a discount.',
      charCount: 55,
      wordCount: 10,
      estimatedMinutes: 0.1,
      estimatedTtsCostInr: 0.11,
      modelUsed: 'gemma4',
    });
    const fetchedDraft = await store.getPodcastDraft(note.id, 'en-IN', 10);
    assert.equal(fetchedDraft?.id, draft.id);
    assert.equal(fetchedDraft?.modelUsed, 'gemma4');

    // Save MP3 podcast and verify Audio Library enrichment + deletion
    const savedPod = await store.savePodcast(
      {
        noteId: note.id,
        langStyle: 'te-IN',
        durationMode: '5m',
        durationMinutes: 5,
        codec: 'mp3',
        modelUsed: 'gemma4+mayura',
        scriptText: 'Test spoken audio script.',
        durationSeconds: 300,
        charCount: 25,
        speakerId: 'raviteja_te_narration',
      },
      Buffer.from([0xff, 0xf3, 0xc4, 0xc4])
    );
    const lib = await store.listAllPodcastsForUser('user_test_1');
    assert.equal(lib.length, 1);
    assert.equal(lib[0].podcast.id, savedPod.id);
    assert.equal(lib[0].noteHeadline, 'Lead with proof');
    assert.equal(lib[0].pathTitle, 'B2B Ghostwriting');

    const deletedPod = await store.deletePodcast(savedPod.id, 'user_test_1');
    assert.equal(deletedPod, true);
    assert.equal((await store.listAllPodcastsForUser('user_test_1')).length, 0);

    // Path traversal guard check (supports both MP3 and legacy WAV)
    assert.equal(store.getPodcastFilePath('../../etc/passwd'), null);
    assert.equal(store.getPodcastFilePath('123e4567-e89b-12d3-a456-426614174000.exe'), null);
    assert.ok(store.getPodcastFilePath('123e4567-e89b-12d3-a456-426614174000.mp3'));
    assert.ok(store.getPodcastFilePath('123e4567-e89b-12d3-a456-426614174000.wav'));

    const loaded = await store.getJourney(journey.id);
    assert.equal(loaded?.goalText, 'No 9-to-5, strong monthly income');
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('wav-client.ts downmixes stereo 48kHz to mono 16kHz and encodes valid PCM WAV', () => {
  // 6 stereo samples at 48 kHz -> 2 mono samples at 16 kHz (3:1 box average)
  const left = new Float32Array([0.6, 0.6, 0.6, -2.0, -2.0, -2.0]);
  const right = new Float32Array([0.2, 0.2, 0.2, 0.0, 0.0, 0.0]);
  const mono = mixAndResampleToMono([left, right], 48000, STT_SAMPLE_RATE);

  assert.equal(mono.length, 2);
  assert.ok(Math.abs(mono[0] - 0.4) < 1e-5);
  assert.ok(Math.abs(mono[1] - -1.0) < 1e-5);

  const wavBuf = encodeMonoFloat32ToWav(mono, STT_SAMPLE_RATE);
  const view = new DataView(wavBuf);
  const bytes = new Uint8Array(wavBuf);
  assert.equal(bytes.byteLength, 44 + 4);
  assert.equal(String.fromCharCode(...bytes.slice(0, 4)), 'RIFF');
  assert.equal(String.fromCharCode(...bytes.slice(8, 12)), 'WAVE');
  assert.equal(String.fromCharCode(...bytes.slice(12, 16)), 'fmt ');
  assert.equal(view.getUint16(20, true), 1); // PCM
  assert.equal(view.getUint16(22, true), 1); // Mono
  assert.equal(view.getUint32(24, true), 16000); // Sample rate
  assert.equal(view.getUint16(34, true), 16); // Bits per sample
  assert.equal(String.fromCharCode(...bytes.slice(36, 40)), 'data');
  assert.equal(view.getUint32(40, true), 4);
  assert.equal(view.getInt16(46, true), -32768);
});
