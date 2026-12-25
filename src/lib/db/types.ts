import type { LangStyleKey } from '../languages';

export interface PathSource {
  title: string;
  url: string;
  snippet: string;
}

export interface CareerPath {
  id: string;
  title: string;
  category: 'freelance' | 'service_business' | 'creator_media' | 'remote_role' | 'hybrid';
  tagline: string;
  summary: string;
  incomeRangeInr: {
    earlyMonths: string;
    established: string;
  };
  rampUpMonths: string;
  startupCapitalInr: string;
  freedomScore: number; // optional legacy compat (not rendered as AI score bars in UI)
  incomeSpeedScore: number;
  stabilityScore: number;
  rejectionToughness: number;
  flexibilityTag?: string;
  demandTag?: string;
  workStyle: 'self_reliant' | 'flexible_job' | 'hybrid';
  dayInLife: string;
  topSoftSkills: string[];
  biggestTrap: string;
  aiResilience?: string;
  sources: PathSource[];
}

export interface JourneyRecord {
  id: string;
  userId: string;
  goalText: string;
  preferredLang: LangStyleKey;
  paths: CareerPath[];
  activePathId: string | null;
  xpTotal: number;
  createdAt: string;
  updatedAt: string;
}

export interface RoadmapModule {
  skillSlug: string;
  order: number;
  title: string;
  focusTag: 'soft_skill' | 'execution';
  moduleType: 'concept' | 'milestone';
  estimatedMinutes: number;
  whyItMatters: string;
  outcome: string;
  /** 4-phase end-to-end practical roadmap metadata (optional for legacy records) */
  phase?: 1 | 2 | 3 | 4;
  phaseTitle?: string;
  manualDeliverable?: string;
  toolsNeeded?: string[];
}

export interface RoadmapRecord {
  id: string;
  journeyId: string;
  userId: string;
  pathId: string;
  pathTitle: string;
  summary: string;
  softSkillRatio: number; // percentage e.g. 70
  modules: RoadmapModule[];
  createdAt: string;
}

export interface MentorNoteContent {
  headline: string;
  coreMentalModel: string;
  bluntCritique: string;
  /** Detailed step-by-step manual walkthrough so learners can execute independently */
  manualSteps?: Array<{
    step: string;
    detail: string;
    checkHint?: string;
  }>;
  indianExamples: Array<{
    scenario: string;
    rookieMove: string;
    proMove: string;
  }>;
  actionPlaybook: string[];
  commonMistakes?: string[];
  copyableScript?: string;
}

export interface PrismRubricCriterion {
  key: string;
  label: string;
  question: string;
}

export interface AssessmentSpec {
  mode: 'ai_evaluated' | 'self_assessed';
  title: string;
  prompt: string;
  deliverableHint: string;
  acceptedInputs: Array<'text' | 'code' | 'audio'>;
  whyThisMode: string;
  idealOutput: string;
  redFlags: string[];
  selfChecklist: string[];
  prismRubric: PrismRubricCriterion[];
  xpReward: number;
}

export interface SkillNoteRecord {
  id: string;
  roadmapId: string;
  userId: string;
  skillSlug: string;
  moduleType: 'concept' | 'milestone';
  baseLang: LangStyleKey;
  note: MentorNoteContent;
  assessment: AssessmentSpec | null;
  completed: boolean;
  selfCheckState: number[];
  createdAt: string;
}

export interface NoteTranslationRecord {
  id: string;
  noteId: string;
  langStyle: LangStyleKey;
  translatedNote: MentorNoteContent;
  translatedAssessmentPrompt?: string;
  translatedAssessmentTitle?: string;
  translatedIdealOutput?: string;
  createdAt: string;
}

export type PodcastDurationMode = 'quick' | 'deep' | '5m' | '10m' | '15m';

export interface PodcastDraftRecord {
  id: string;
  noteId: string;
  langStyle: LangStyleKey;
  durationMinutes: 5 | 10 | 15;
  scriptText: string;
  charCount: number;
  wordCount: number;
  estimatedMinutes: number;
  estimatedTtsCostInr: number;
  modelUsed: string;
  updatedAt: string;
}

export interface NotePodcastRecord {
  id: string;
  noteId: string;
  langStyle: LangStyleKey;
  durationMode: PodcastDurationMode;
  durationMinutes?: 5 | 10 | 15;
  codec?: 'mp3' | 'wav';
  modelUsed?: string;
  scriptText: string;
  audioUrl: string;
  durationSeconds: number;
  charCount: number;
  speakerId: string;
  createdAt: string;
}

export interface RubricEvaluationResult {
  relevanceProb: number;
  relevancePassed: boolean;
  criteria: Array<{
    key: string;
    label: string;
    prob: number;
    passed: boolean;
  }>;
  overallPassed: boolean;
  scorePercent: number;
  observedEvidence?: string[];
  specificGaps?: string[];
  readyToUseUpgrade?: string;
}

export interface AssessmentCommentRecord {
  id: string;
  noteId: string;
  userId: string;
  authorRole: 'user' | 'ai_mentor';
  commentKind: 'question' | 'submission' | 'evaluation' | 'reply';
  inputMode: 'text' | 'code' | 'audio_transcript';
  body: string;
  rubric: RubricEvaluationResult | null;
  createdAt: string;
}

export interface UsageLogRecord {
  id: string;
  userId: string;
  action: 'paths' | 'podcast' | 'translate' | 'evaluate' | 'comment';
  estimatedCostInr: number;
  createdAt: string;
}

export interface SearchCacheRecord {
  queryHash: string;
  query: string;
  results: PathSource[];
  cachedAt: string;
}

export interface LocalDbSnapshot {
  journeys: JourneyRecord[];
  roadmaps: RoadmapRecord[];
  notes: SkillNoteRecord[];
  translations: NoteTranslationRecord[];
  podcastDrafts?: PodcastDraftRecord[];
  podcasts: NotePodcastRecord[];
  comments: AssessmentCommentRecord[];
  usageLogs: UsageLogRecord[];
  searchCache: SearchCacheRecord[];
}
