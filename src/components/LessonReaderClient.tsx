'use client';

import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Loader2,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AppShell } from './AppShell';
import { AssessmentThread } from './AssessmentThread';
import { LanguageSelector } from './LanguageSelector';
import { SoloPodcastPlayer } from './SoloPodcastPlayer';
import type {
  AssessmentCommentRecord,
  JourneyRecord,
  NotePodcastRecord,
  NoteTranslationRecord,
  RoadmapRecord,
  SkillNoteRecord,
} from '@/lib/db/types';
import type { LangStyleKey } from '@/lib/languages';
import { cn } from '@/lib/utils';

export function LessonReaderClient({
  journeyId,
  skillSlug,
}: {
  journeyId: string;
  skillSlug: string;
}) {
  const router = useRouter();
  const [journey, setJourney] = useState<JourneyRecord | null>(null);
  const [roadmap, setRoadmap] = useState<RoadmapRecord | null>(null);
  const [activeNote, setActiveNote] = useState<SkillNoteRecord | null>(null);
  const [translations, setTranslations] = useState<NoteTranslationRecord[]>([]);
  const [podcasts, setPodcasts] = useState<NotePodcastRecord[]>([]);
  const [comments, setComments] = useState<AssessmentCommentRecord[]>([]);

  const [readingLang, setReadingLang] = useState<LangStyleKey>('en-IN');
  const [translating, setTranslating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [copiedScript, setCopiedScript] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const jRes = await fetch(`/api/journeys/${journeyId}`);
        const jData = (await jRes.json()) as {
          error?: string;
          journey?: JourneyRecord;
          roadmap?: RoadmapRecord | null;
        };
        if (!jRes.ok || !jData.journey || !jData.roadmap) {
          throw new Error(jData.error || 'Locked roadmap not found.');
        }

        const nRes = await fetch('/api/note', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ roadmapId: jData.roadmap.id, skillSlug }),
        });
        const nData = (await nRes.json()) as {
          error?: string;
          note?: SkillNoteRecord;
          translations?: NoteTranslationRecord[];
          podcasts?: NotePodcastRecord[];
          comments?: AssessmentCommentRecord[];
        };
        if (!nRes.ok || !nData.note) {
          throw new Error(nData.error || 'Could not load lesson guide.');
        }

        if (!mounted) return;
        setJourney(jData.journey);
        setRoadmap(jData.roadmap);
        setReadingLang(jData.journey.preferredLang || 'en-IN');
        setActiveNote(nData.note);
        setTranslations(nData.translations ?? []);
        setPodcasts(nData.podcasts ?? []);
        setComments(nData.comments ?? []);
      } catch (err: unknown) {
        if (mounted) setError(err instanceof Error ? err.message : 'Failed to load lesson.');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void load();
    return () => {
      mounted = false;
    };
  }, [journeyId, skillSlug]);

  async function handleReadingLangChange(nextLang: LangStyleKey) {
    setReadingLang(nextLang);
    if (!activeNote || nextLang === 'en-IN') return;
    if (translations.some((t) => t.langStyle === nextLang)) return;

    setTranslating(true);
    setError(null);
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ noteId: activeNote.id, langStyle: nextLang }),
      });
      const data = (await res.json()) as {
        error?: string;
        translation?: NoteTranslationRecord;
      };
      if (!res.ok || !data.translation) {
        throw new Error(data.error || 'Translation failed.');
      }
      setTranslations((prev) => [
        ...prev.filter((t) => t.langStyle !== nextLang),
        data.translation!,
      ]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not switch reading language.');
      setReadingLang('en-IN');
    } finally {
      setTranslating(false);
    }
  }

  async function markConceptDone() {
    if (!activeNote || activeNote.completed) return;
    const res = await fetch('/api/assess/self-check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        noteId: activeNote.id,
        checkedIndices: [],
        markConceptDone: true,
      }),
    });
    const data = (await res.json()) as { completed?: boolean; xpAwarded?: number };
    if (res.ok && data.completed) {
      handleNoteCompletion({ completed: true, xpAwarded: data.xpAwarded });
    }
  }

  function handleNoteCompletion(patch: {
    completed: boolean;
    selfCheckState?: number[];
    xpAwarded?: number;
  }) {
    if (!activeNote) return;
    setActiveNote({
      ...activeNote,
      completed: patch.completed,
      selfCheckState: patch.selfCheckState ?? activeNote.selfCheckState,
    });
    if (patch.xpAwarded && patch.xpAwarded > 0) {
      setJourney((prev) => (prev ? { ...prev, xpTotal: prev.xpTotal + patch.xpAwarded! } : prev));
    }
  }

  const activeTranslation =
    readingLang !== 'en-IN' ? translations.find((t) => t.langStyle === readingLang) ?? null : null;
  const displayedNote = activeTranslation?.translatedNote ?? activeNote?.note ?? null;

  const moduleIdx = roadmap?.modules.findIndex((m) => m.skillSlug === skillSlug) ?? -1;
  const prevMod = moduleIdx > 0 && roadmap ? roadmap.modules[moduleIdx - 1] : null;
  const nextMod =
    moduleIdx >= 0 && roadmap && moduleIdx < roadmap.modules.length - 1
      ? roadmap.modules[moduleIdx + 1]
      : null;

  return (
    <AppShell totalXp={journey?.xpTotal ?? 0}>
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-10">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24">
            <Loader2 className="h-6 w-6 animate-spin text-[#B87914]" />
            <p className="mt-3 text-[13.5px] text-[#524D45]">
              Preparing your hands-on lesson guide...
            </p>
          </div>
        ) : !journey || !roadmap || !activeNote || !displayedNote ? (
          <div className="editorial-card mx-auto max-w-md rounded-2xl p-8 text-center">
            <h1 className="font-display text-xl font-bold text-[#181614]">Lesson unavailable</h1>
            <p className="mt-2 text-[13.5px] text-[#524D45]">{error || 'Return to your roadmap.'}</p>
            <Link
              href={`/journey/${journeyId}`}
              className="mt-5 inline-flex h-9 items-center rounded-full bg-[#181614] px-5 text-[13px] font-semibold text-[#FAF8F4]"
            >
              Back to roadmap
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Clean Contextual Header Bar (keeps global sidebar calm!) */}
            <div className="flex flex-col gap-2.5 border-b border-[#E5DFD2] pb-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
              <div className="flex items-center justify-between gap-3 sm:contents">
                <Link
                  href={`/journey/${journey.id}`}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 text-[13px] font-medium text-[#524D45] hover:text-[#181614] sm:order-1"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Roadmap
                </Link>

                <div className="flex min-w-0 items-center gap-2 sm:order-3">
                  <span className="hidden text-[12px] text-[#787166] sm:inline">Note language:</span>
                  <LanguageSelector
                    value={readingLang}
                    onChange={(l) => void handleReadingLangChange(l)}
                    loading={translating}
                    compact
                  />
                </div>
              </div>

              {/* Compact Lesson Jump Switcher */}
              <div className="relative inline-flex h-9 w-full items-center rounded-full border border-[#DDD5C5] bg-white px-3 text-[12px] sm:order-2 sm:mr-auto sm:h-8 sm:w-auto">
                <select
                  aria-label="Jump to lesson"
                  value={skillSlug}
                  onChange={(e) =>
                    router.push(`/journey/${journey.id}/lesson/${e.target.value}`)
                  }
                  style={{ WebkitAppearance: 'none', MozAppearance: 'none', appearance: 'none' }}
                  className="w-full min-w-0 truncate bg-transparent pr-5 font-semibold text-[#181614] outline-none sm:max-w-[230px] cursor-pointer"
                >
                  {roadmap.modules.map((m) => (
                    <option key={m.skillSlug} value={m.skillSlug}>
                      {String(m.order).padStart(2, '0')}. {m.title}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-[#787166]" />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-[#EABAB5] bg-[#FCECEB] px-4 py-3 text-[13px] text-[#9A2D23]">
                {error}
              </div>
            )}

            {/* Single-Click Multilingual Audio Episode Player */}
            <SoloPodcastPlayer
              noteId={activeNote.id}
              defaultLangStyle={readingLang}
              existingPodcasts={podcasts}
              lessonTitle={displayedNote.headline}
              lessonHref={`/journey/${journey.id}/lesson/${skillSlug}`}
              onPodcastCreated={(podcast) =>
                setPodcasts((prev) => [
                  podcast,
                  ...prev.filter(
                    (p) =>
                      !(
                        p.langStyle === podcast.langStyle &&
                        p.durationMode === podcast.durationMode
                      )
                  ),
                ])
              }
            />

            {/* Hands-On Manual Guide */}
            <article className="editorial-card rounded-3xl p-5 sm:p-9">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECE6DA] pb-4">
                <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold">
                  <span className="font-mono text-[#787166]">
                    Lesson {String(moduleIdx + 1).padStart(2, '0')} of {roadmap.modules.length}
                  </span>
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-0.5',
                      activeNote.moduleType === 'milestone'
                        ? 'border border-[#EAD4A2] bg-[#FDF4DF] text-[#8A5A0A]'
                        : 'border border-[#BBE0D3] bg-[#E7F4EF] text-[#1D6A54]'
                    )}
                  >
                    {activeNote.moduleType === 'milestone' ? 'Hands-on milestone' : 'Foundation guide'}
                  </span>
                </div>

                {activeNote.moduleType === 'concept' && (
                  <button
                    type="button"
                    onClick={() => void markConceptDone()}
                    disabled={activeNote.completed}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-[12px] font-semibold cursor-pointer transition-colors',
                      activeNote.completed
                        ? 'border-[#BBE0D3] bg-[#E7F4EF] text-[#1D6A54]'
                        : 'border-[#DDD5C5] bg-[#F8F6F1] text-[#181614] hover:border-[#181614]/40'
                    )}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {activeNote.completed ? 'Completed (+50 XP)' : 'Mark lesson complete'}
                  </button>
                )}
              </div>

              <h1 className="mt-6 font-display text-2xl font-extrabold leading-[1.15] tracking-tight text-[#181614] sm:text-[2rem]">
                {displayedNote.headline}
              </h1>

              <div className="mt-6 space-y-7 max-w-[68ch]">
                <section>
                  <h2 className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-[#787166]">
                    Core mental model
                  </h2>
                  <p className="mt-2 whitespace-pre-wrap text-[15.5px] leading-[1.78] text-[#2F2C27]">
                    {displayedNote.coreMentalModel}
                  </p>
                </section>

                {activeNote.note.manualSteps && activeNote.note.manualSteps.length > 0 && (
                  <section>
                    <h2 className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-[#8A5A0A]">
                      Step-by-step manual walkthrough
                    </h2>
                    <div className="mt-3 space-y-3">
                      {activeNote.note.manualSteps.map((s, idx) => (
                        <div
                          key={idx}
                          className="rounded-2xl border border-[#E5DFD2] bg-[#F8F6F1] p-4"
                        >
                          <div className="flex items-start gap-3">
                            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#181614] font-mono text-[11px] font-semibold text-[#FAF8F4]">
                              {idx + 1}
                            </span>
                            <div>
                              <h3 className="text-[14.5px] font-bold text-[#181614]">{s.step}</h3>
                              <p className="mt-1 text-[14px] leading-relaxed text-[#4B463F]">
                                {s.detail}
                              </p>
                              {s.checkHint && (
                                <p className="mt-2 text-[12.5px] font-medium text-[#1D6A54]">
                                  Check: {s.checkHint}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                <section className="rounded-r-xl border-l-3 border-[#B87914] bg-[#FDF4DF]/70 px-4 py-3.5">
                  <h2 className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-[#8A5A0A]">
                    Blunt critique
                  </h2>
                  <p className="mt-1.5 whitespace-pre-wrap text-[14.5px] leading-[1.7] text-[#3B3221]">
                    {displayedNote.bluntCritique}
                  </p>
                </section>

                <section>
                  <h2 className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-[#787166]">
                    Real Indian scenarios
                  </h2>
                  <div className="mt-3 space-y-3">
                    {displayedNote.indianExamples.map((ex, i) => (
                      <div
                        key={i}
                        className="rounded-2xl border border-[#E5DFD2] bg-[#FCFBF8] p-4"
                      >
                        <p className="text-[14px] font-bold text-[#181614]">{ex.scenario}</p>
                        <div className="mt-2.5 grid grid-cols-1 gap-3 text-[13px] sm:grid-cols-2">
                          <div className="rounded-xl bg-[#F3EFE8] p-3 text-[#524D45]">
                            <span className="block text-[10.5px] font-bold uppercase tracking-wider text-[#787166]">
                              Weak move
                            </span>
                            {ex.rookieMove}
                          </div>
                          <div className="rounded-xl bg-[#E7F4EF] p-3 text-[#174A3B]">
                            <span className="block text-[10.5px] font-bold uppercase tracking-wider text-[#1D6A54]">
                              Pro move
                            </span>
                            {ex.proMove}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {activeNote.note.commonMistakes && activeNote.note.commonMistakes.length > 0 && (
                  <section>
                    <h2 className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-[#787166]">
                      Common mistakes to avoid
                    </h2>
                    <ul className="mt-2.5 space-y-2 text-[14px] text-[#4B463F]">
                      {activeNote.note.commonMistakes.map((m, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <AlertTriangle className="mt-1 h-3.5 w-3.5 shrink-0 text-[#B87914]" />
                          <span>{m}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                <section>
                  <h2 className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-[#787166]">
                    Action playbook
                  </h2>
                  <ol className="mt-3 space-y-2.5">
                    {displayedNote.actionPlaybook.map((step, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-3 text-[14.5px] leading-relaxed text-[#2F2C27]"
                      >
                        <span className="mt-0.5 flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-full bg-[#EFEAE0] font-mono text-[11px] font-semibold text-[#181614]">
                          {i + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </section>

                {displayedNote.copyableScript && (
                  <section className="rounded-2xl border border-[#BBE0D3] bg-[#E7F4EF]/45 p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-[#1D6A54]">
                        Ready-to-adapt template / script
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard.writeText(displayedNote.copyableScript || '');
                          setCopiedScript(true);
                          setTimeout(() => setCopiedScript(false), 1800);
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-[#BBE0D3] bg-white px-3 py-1 text-[11.5px] font-semibold text-[#1D6A54] hover:bg-[#E7F4EF] cursor-pointer"
                      >
                        {copiedScript ? (
                          <>
                            <Check className="h-3 w-3" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                    <p className="mt-2.5 whitespace-pre-wrap text-[14px] leading-relaxed text-[#181614]">
                      {displayedNote.copyableScript}
                    </p>
                  </section>
                )}
              </div>
            </article>

            {/* Milestone Assessment & Q&A Thread */}
            <AssessmentThread
              note={activeNote}
              translatedTitle={activeTranslation?.translatedAssessmentTitle}
              translatedPrompt={activeTranslation?.translatedAssessmentPrompt}
              langStyle={readingLang}
              comments={comments}
              onCommentsAdded={(added) => setComments((prev) => [...prev, ...added])}
              onCompletionChange={handleNoteCompletion}
            />

            {/* Prev / Next Navigation */}
            <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
              {prevMod ? (
                <Link
                  href={`/journey/${journey.id}/lesson/${prevMod.skillSlug}`}
                  className="inline-flex h-10.5 min-w-0 items-center justify-center gap-2 rounded-full border border-[#D8D0C0] bg-white px-5 text-[13px] font-semibold text-[#181614] hover:bg-[#F1EDE4] sm:h-10 sm:max-w-[48%]"
                >
                  <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{prevMod.title}</span>
                </Link>
              ) : (
                <span className="hidden sm:block" />
              )}
              {nextMod ? (
                <Link
                  href={`/journey/${journey.id}/lesson/${nextMod.skillSlug}`}
                  className="inline-flex h-10.5 min-w-0 items-center justify-center gap-2 rounded-full bg-[#181614] px-5 text-[13px] font-semibold text-[#FAF8F4] hover:bg-[#2E2B27] sm:h-10 sm:max-w-[48%]"
                >
                  <span className="truncate">Next: {nextMod.title}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#E5B24C]" />
                </Link>
              ) : (
                <Link
                  href={`/journey/${journey.id}`}
                  className="inline-flex h-10.5 items-center justify-center gap-2 rounded-full bg-[#181614] px-5 text-[13px] font-semibold text-[#FAF8F4] hover:bg-[#2E2B27] sm:h-10"
                >
                  Finish roadmap
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#E5B24C]" />
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
