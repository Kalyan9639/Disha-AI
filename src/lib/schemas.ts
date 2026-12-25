import { z } from 'zod';
import type { PrismRubricCriterion, RubricEvaluationResult } from './db/types';

export const LangStyleSchema = z.enum([
  'en-IN',
  'hinglish',
  'tenglish',
  'hi-IN',
  'te-IN',
  'ta-IN',
  'kn-IN',
  'ml-IN',
  'bn-IN',
  'mr-IN',
  'gu-IN',
  'pa-IN',
  'od-IN',
]);

export const PathSourceSchema = z.object({
  title: z.string().min(1),
  url: z.string().url(),
  snippet: z.string(),
});

export const CareerPathSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(2),
  category: z.enum(['freelance', 'service_business', 'creator_media', 'remote_role', 'hybrid']),
  tagline: z.string().min(2),
  summary: z.string().min(10),
  incomeRangeInr: z.object({
    earlyMonths: z.string().min(1),
    established: z.string().min(1),
  }),
  rampUpMonths: z.string().min(1),
  startupCapitalInr: z.string().min(1),
  freedomScore: z.number().min(1).max(10).default(5),
  incomeSpeedScore: z.number().min(1).max(10).default(5),
  stabilityScore: z.number().min(1).max(10).default(5),
  rejectionToughness: z.number().min(1).max(10).default(5),
  flexibilityTag: z.string().optional(),
  demandTag: z.string().optional(),
  workStyle: z.enum(['self_reliant', 'flexible_job', 'hybrid']),
  dayInLife: z.string().min(10),
  topSoftSkills: z.array(z.string()).min(2).max(5),
  biggestTrap: z.string().min(5),
  aiResilience: z.string().min(8).optional(),
  sources: z.array(PathSourceSchema).default([]),
});

export const PathsResponseSchema = z.object({
  paths: z.array(CareerPathSchema).min(3).max(10),
});

export const RoadmapModuleSchema = z.object({
  skillSlug: z.string().min(1),
  order: z.number().int().min(1),
  title: z.string().min(2),
  focusTag: z.enum(['soft_skill', 'execution']),
  moduleType: z.enum(['concept', 'milestone']),
  estimatedMinutes: z.number().int().min(5).max(120),
  whyItMatters: z.string().min(5),
  outcome: z.string().min(5),
});

export const RoadmapOutputSchema = z.object({
  summary: z.string().min(10),
  softSkillRatio: z.number().min(0).max(100),
  modules: z.array(RoadmapModuleSchema).min(4).max(7),
});

export const MentorNoteContentSchema = z.object({
  headline: z.string().min(4),
  coreMentalModel: z.string().min(20),
  bluntCritique: z.string().min(20),
  indianExamples: z
    .array(
      z.object({
        scenario: z.string().min(4),
        rookieMove: z.string().min(4),
        proMove: z.string().min(4),
      })
    )
    .min(2)
    .max(4),
  actionPlaybook: z.array(z.string().min(4)).min(3).max(6),
  copyableScript: z.string().optional(),
});

export const AssessmentSpecSchema = z.object({
  mode: z.enum(['ai_evaluated', 'self_assessed']),
  title: z.string().min(4),
  prompt: z.string().min(15),
  deliverableHint: z.string().min(4),
  acceptedInputs: z.array(z.enum(['text', 'code', 'audio'])).min(1),
  whyThisMode: z.string().min(5),
  idealOutput: z.string().min(20),
  redFlags: z.array(z.string().min(3)).min(2).max(5),
  selfChecklist: z.array(z.string().min(4)).min(3).max(6),
  prismRubric: z
    .array(
      z.object({
        key: z.string().min(1),
        label: z.string().min(3),
        question: z.string().min(8),
      })
    )
    .default([]),
  xpReward: z.number().int().min(50).max(300).default(120),
});

export const NoteBundleSchema = z.object({
  note: MentorNoteContentSchema,
  assessment: AssessmentSpecSchema.nullable(),
});

export const CritiqueOutputSchema = z.object({
  observedEvidence: z.array(z.string()).min(1).max(5),
  specificGaps: z.array(z.string()).max(5),
  replyMessage: z.string().min(10),
  readyToUseUpgrade: z.string().optional(),
});

/**
 * Deterministic, anti-sycophancy pass/fail calculation from calibrated Sarvam Prism probabilities.
 * Keeps pass/fail strictly in TypeScript code rather than trusting LLM vibes.
 */
export function computePrismRubricOutcome(
  relevanceProb: number,
  criteriaConfig: PrismRubricCriterion[],
  probabilitiesByKey: Record<string, number>,
  options?: { relevanceThreshold?: number; criterionThreshold?: number; passRatio?: number }
): RubricEvaluationResult {
  const relevanceThreshold = options?.relevanceThreshold ?? 0.7;
  const criterionThreshold = options?.criterionThreshold ?? 0.62;
  const passRatio = options?.passRatio ?? 0.75;

  const clampedRel = Math.max(0, Math.min(1, relevanceProb));
  const relevancePassed = clampedRel >= relevanceThreshold;

  const criteria = criteriaConfig.map((item) => {
    const raw = probabilitiesByKey[item.key] ?? 0;
    const prob = Math.max(0, Math.min(1, raw));
    return {
      key: item.key,
      label: item.label,
      prob,
      passed: prob >= criterionThreshold,
    };
  });

  const passedCount = criteria.filter((c) => c.passed).length;
  const requiredPasses = Math.max(1, Math.ceil(criteria.length * passRatio));
  const overallPassed = relevancePassed && passedCount >= requiredPasses;

  let scorePercent = 0;
  if (!relevancePassed) {
    scorePercent = Math.round(clampedRel * 25);
  } else if (criteria.length > 0) {
    const avgProb = criteria.reduce((sum, c) => sum + c.prob, 0) / criteria.length;
    scorePercent = Math.round(avgProb * 100);
  }

  return {
    relevanceProb: Number(clampedRel.toFixed(3)),
    relevancePassed,
    criteria: criteria.map((c) => ({ ...c, prob: Number(c.prob.toFixed(3)) })),
    overallPassed,
    scorePercent,
  };
}

/**
 * Keeps only verified URLs that came directly from Tavily search results (prevents hallucinated links).
 */
export function filterGroundedSources<T extends { url: string }>(
  sources: T[],
  allowedUrls: Set<string>
): T[] {
  return sources.filter((s) => allowedUrls.has(s.url.trim()));
}

/**
 * Deterministic AI-Era Obsolescence Guard:
 * Rejects standalone commodity roles heavily displaced by generative AI in 2025-2026
 * (WEF Future of Jobs & Upwork Workforce Index: basic copywriting/blog writing, manual data entry,
 * basic translation/transcription, template logo design, fellowships, or vague "General Freelance").
 */
const OUTDATED_TITLE_PATTERNS: RegExp[] = [
  /\bcopywrit(er|ing)\b/i,
  /\b(seo |blog |article |content )?writ(er|ing)\b/i,
  /\bdata\s*entry\b/i,
  /\btyping\s*(job|work|clerk)\b/i,
  /\btranscription(ist)?\b/i,
  /\bbasic\s+translat(or|ion)\b/i,
  /\blogo\s+design(er)?\b/i,
  /\bfellowship\b/i,
  /\bscholarship\b/i,
  /^general\s+freelanc/i,
  /\bwork-from-hire\b/i,
  /\bsurvey\s+fill/i,
];

const HIGH_VALUE_RESCUE_PATTERNS: RegExp[] = [
  /\bstrateg(y|ist)\b/i,
  /\bpositioning\b/i,
  /\bdirector\b/i,
  /\borchestrat/i,
  /\bworkflow\b/i,
  /\btechnical\s+architect/i,
];

export function isOutdatedCommodityPath(title: string): boolean {
  const clean = title.trim();
  if (!clean) return true;
  const matchesBlocked = OUTDATED_TITLE_PATTERNS.some((rx) => rx.test(clean));
  if (!matchesBlocked) return false;
  // Allow only if explicitly elevated to high-judgment strategy/orchestration (never raw writing/entry)
  if (/\b(data\s*entry|typing|fellowship|scholarship|work-from-hire|^general\s+freelanc)/i.test(clean)) {
    return true;
  }
  return !HIGH_VALUE_RESCUE_PATTERNS.some((rx) => rx.test(clean));
}

/**
 * Deterministic Anti-Gaming Check:
 * Detects if a learner copy-pasted the assignment prompt or the 10/10 Ideal Output benchmark.
 */
function buildWordTrigrams(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\u0900-\u0d7f\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1);
  const set = new Set<string>();
  if (words.length < 4) return set;
  for (let i = 0; i <= words.length - 3; i++) {
    set.add(`${words[i]} ${words[i + 1]} ${words[i + 2]}`);
  }
  return set;
}

export function checkCopyPasteOverlap(
  submission: string,
  references: Array<string | undefined | null>,
  threshold = 0.65
): { isCopied: boolean; maxOverlap: number } {
  const subGrams = buildWordTrigrams(submission);
  if (subGrams.size < 4) return { isCopied: false, maxOverlap: 0 };

  let maxOverlap = 0;
  for (const ref of references) {
    if (!ref) continue;
    const refGrams = buildWordTrigrams(ref);
    if (refGrams.size < 4) continue;
    let hits = 0;
    for (const g of subGrams) {
      if (refGrams.has(g)) hits += 1;
    }
    const overlap = hits / subGrams.size;
    if (overlap > maxOverlap) maxOverlap = overlap;
  }

  return {
    isCopied: maxOverlap >= threshold,
    maxOverlap: Number(maxOverlap.toFixed(3)),
  };
}
