'use client';

import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  Wallet,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { LanguageSelector } from './LanguageSelector';
import { HeroShowcaseVisual } from './HeroShowcaseVisual';
import { VoiceRecorderButton } from './VoiceRecorderButton';
import { EditorialCard } from './ui/motion-primitives';
import type { CareerPath, PathSource } from '@/lib/db/types';
import {
  loadGuestPreview,
  saveGuestPreview,
  setGuestPendingPath,
} from '@/lib/guest-cache';
import type { LangStyleKey } from '@/lib/languages';
import { GOAL_PRESETS } from '@/lib/presets';
import { cn, extractDomain } from '@/lib/utils';

type FilterMode = 'all' | 'self_reliant' | 'hybrid' | 'flexible_job';

const FILTERS: Array<{ key: FilterMode; label: string }> = [
  { key: 'all', label: 'All options' },
  { key: 'self_reliant', label: 'Self-reliant' },
  { key: 'hybrid', label: 'Hybrid' },
  { key: 'flexible_job', label: 'Flexible jobs' },
];

const HERO_CHIPS = [
  { label: 'Escape the 9-to-5', preset: GOAL_PRESETS[0].goal },
  { label: 'Earn from my hometown', preset: GOAL_PRESETS[1].goal },
  { label: 'People skills over coding', preset: GOAL_PRESETS[2].goal },
];

export function GoalHomeClient() {
  const router = useRouter();
  const [goalText, setGoalText] = useState('');
  const [preferredLang, setPreferredLang] = useState<LangStyleKey>('en-IN');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<{
    paths: CareerPath[];
    sources: PathSource[];
  } | null>(null);
  const [filter, setFilter] = useState<FilterMode>('all');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [startingPathId, setStartingPathId] = useState<string | null>(null);

  function toggleExpanded(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const resultsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => {
      const cached = loadGuestPreview();
      if (cached && cached.paths.length > 0) {
        setGoalText((prev) => prev || cached.goalText);
        setPreferredLang(cached.preferredLang);
        setResults((prev) =>
          prev ?? {
            paths: cached.paths,
            sources: cached.sources ?? [],
          }
        );
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  async function handleDiscover(overrideGoal?: string) {
    const finalGoal = (overrideGoal ?? goalText).trim();
    if (finalGoal.length < 10) {
      setError('Tell us a bit more about the life or income you want (at least 10 characters).');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/paths', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goalText: finalGoal, preferredLang }),
      });

      const data = (await res.json()) as {
        error?: string;
        paths: CareerPath[];
        sources: PathSource[];
      };

      if (!res.ok) {
        throw new Error(data.error || 'Could not explore paths right now.');
      }

      setGoalText(finalGoal);
      setResults({
        paths: data.paths,
        sources: data.sources ?? [],
      });
      setFilter('all');
      setExpandedIds(data.paths[0]?.id ? new Set([data.paths[0].id]) : new Set());

      saveGuestPreview({
        goalText: finalGoal,
        preferredLang,
        paths: data.paths,
        sources: data.sources ?? [],
        savedAt: new Date().toISOString(),
      });

      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please retry.');
    } finally {
      setLoading(false);
    }
  }

  const filteredPaths = useMemo(() => {
    if (!results) return [];
    if (filter === 'all') return results.paths;
    return results.paths.filter((p) => p.workStyle === filter);
  }, [results, filter]);

  function handleCommitPath(pathId: string) {
    setStartingPathId(pathId);
    setGuestPendingPath(pathId);
    router.push('/sign-in?redirect_url=/dashboard?importGuest=1');
  }

  return (
    <div className="w-full">
      {/* BALANCED EDITORIAL HERO — Calm copy + composer left, tactile layered product visual right */}
      <section className="paper-hero-bg overflow-x-clip border-b border-[#E5DFD2]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-6 px-4 pb-8 pt-6 sm:gap-10 sm:px-8 sm:pb-16 sm:pt-14 lg:grid-cols-[1.08fr_0.92fr] lg:gap-14 lg:pb-24 lg:pt-24">
          <motion.div
            initial={{ opacity: 0.3, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="min-w-0"
          >
            <h1 className="font-display text-balance text-[2.1rem] font-extrabold leading-[1.08] tracking-[-0.035em] text-[#181614] sm:text-[3.35rem] lg:text-[3.9rem]">
              Own practical skills.
              <span className="block text-[#7A7165]">Build income on your terms.</span>
            </h1>

            <p className="mt-3 max-w-lg text-[14.5px] leading-[1.6] text-[#524D45] sm:mt-5 sm:text-[17.5px] sm:leading-[1.68]">
              Tell us the freedom and income you want. Pick one real path, practice it step by step by hand, and ship proof.
            </p>

            {/* Generous, uncluttered Goal Composer */}
            <div className="mt-5 max-w-xl rounded-2xl border border-[#DED7C9] bg-white p-3.5 shadow-[0_2px_10px_-4px_rgba(24,22,20,0.06)] transition-colors focus-within:border-[#181614]/40 sm:mt-9 sm:p-5">
              <textarea
                value={goalText}
                onChange={(e) => setGoalText(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    void handleDiscover();
                  }
                }}
                rows={3}
                placeholder='e.g. "I want flexible work from my hometown earning ₹80,000+/month without a rigid desk job."'
                className="w-full resize-none bg-transparent text-[14.5px] leading-relaxed text-[#181614] placeholder:text-[#968E80] outline-none sm:text-[15px]"
              />

              <div className="mt-3 flex flex-col gap-2.5 border-t border-[#EFEAE0] pt-3 sm:mt-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:pt-4">
                <div className="flex min-w-0 items-center gap-2">
                  <VoiceRecorderButton
                    languageKey={preferredLang}
                    size="sm"
                    label="Speak"
                    onTranscript={(text) =>
                      setGoalText((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text))
                    }
                    onError={(msg) => setError(msg)}
                    disabled={loading}
                  />
                  <LanguageSelector
                    value={preferredLang}
                    onChange={setPreferredLang}
                    compact
                    className="flex-1 sm:flex-initial"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => void handleDiscover()}
                  disabled={loading}
                  className="inline-flex h-10.5 w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#181614] px-6 text-[13.5px] font-semibold text-[#FAF8F4] transition-colors hover:bg-[#2E2B27] disabled:opacity-60 sm:h-10 sm:w-auto cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E5B24C]" />
                      Finding options...
                    </>
                  ) : (
                    <>
                      Explore paths
                      <ArrowRight className="h-3.5 w-3.5 text-[#E5B24C]" />
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Quiet starter links — clean compact swipe rail with edge fade on mobile, airy underlines on desktop */}
            <div className="no-scrollbar -mx-4 mt-3.5 flex items-center gap-1.5 overflow-x-auto px-4 pb-0.5 [mask-image:linear-gradient(to_right,black_86%,transparent_100%)] sm:mx-0 sm:mt-5 sm:flex-wrap sm:gap-x-5 sm:gap-y-2 sm:overflow-visible sm:px-0 sm:pb-0 sm:[mask-image:none]">
              {HERO_CHIPS.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => void handleDiscover(chip.preset)}
                  disabled={loading}
                  className="shrink-0 whitespace-nowrap rounded-full border border-[#DDD5C5] bg-white/85 px-2.5 py-1.5 text-[11.5px] font-medium text-[#524D45] transition-colors hover:border-[#181614]/35 hover:text-[#181614] sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:text-[13px] sm:font-normal sm:text-[#6B6358] sm:underline sm:decoration-[#D3CAB9] sm:underline-offset-4 sm:hover:decoration-[#181614] cursor-pointer disabled:opacity-50"
                >
                  {chip.label}
                </button>
              ))}
              <span className="w-3 shrink-0 sm:hidden" aria-hidden />
            </div>

            {error && (
              <div className="mt-4 max-w-xl flex items-start gap-2.5 rounded-xl border border-[#EABAB5] bg-[#FCECEB] px-4 py-3 text-[13px] text-[#9A2D23] sm:mt-5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </motion.div>

          {/* Right visual anchor (desktop layered cards) / Compact Pocket Studio Deck (mobile) */}
          <div className="min-w-0">
            <HeroShowcaseVisual />
          </div>
        </div>
      </section>

      {/* GUEST PATH EXPLORER RESULTS */}
      {results && (
        <section
          ref={resultsRef}
          className="scroll-mt-16 border-b border-[#E5DFD2] bg-[#F1EDE4]/65 py-14 sm:py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col gap-4 border-b border-[#DFD7C8] pb-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-[13px] font-semibold text-[#8A5A0A]">
                  {results.paths.length} realistic options for your goal
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#181614] sm:text-3xl">
                  Pick one path to commit to.
                </h2>
                <p className="mt-1.5 max-w-xl text-[14px] text-[#524D45]">
                  When you sign in, you will learn only the one path you choose. The remaining names stay saved inside your goal history.
                </p>
              </div>

              <div className="no-scrollbar -mx-4 flex items-center overflow-x-auto px-4 sm:mx-0 sm:px-0">
                <div className="inline-flex flex-nowrap items-center gap-0.5 rounded-full border border-[#DDD5C5] bg-white p-0.5 sm:gap-1 sm:p-1">
                  {FILTERS.map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setFilter(f.key)}
                      className={cn(
                        'shrink-0 rounded-full px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors whitespace-nowrap sm:px-3.5 sm:text-[12px] cursor-pointer',
                        filter === f.key
                          ? 'bg-[#181614] text-[#FAF8F4]'
                          : 'text-[#524D45] hover:text-[#181614]'
                      )}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredPaths.map((p) => {
                const isExpanded = expandedIds.has(p.id);
                const isStarting = startingPathId === p.id;

                return (
                  <EditorialCard key={p.id} className="flex flex-col p-5">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={cn(
                          'inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                          p.workStyle === 'self_reliant'
                            ? 'border-[#BBE0D3] bg-[#E7F4EF] text-[#1D6A54]'
                            : p.workStyle === 'hybrid'
                              ? 'border-[#EAD4A2] bg-[#FDF4DF] text-[#8A5A0A]'
                              : 'border-[#DDD5C5] bg-[#F1EDE4] text-[#4B463F]'
                        )}
                      >
                        {p.workStyle === 'self_reliant'
                          ? 'Self-reliant'
                          : p.workStyle === 'hybrid'
                            ? 'Hybrid'
                            : 'Flexible job'}
                      </span>
                      <span className="font-mono text-[11px] text-[#787166]">
                        {p.rampUpMonths}
                      </span>
                    </div>

                    <h3 className="mt-3 font-display text-[17.5px] font-bold leading-snug text-[#181614]">
                      {p.title}
                    </h3>
                    <p className="mt-1 text-[13px] font-medium text-[#8A5A0A]">{p.tagline}</p>
                    <p className="mt-2.5 text-[13.5px] leading-relaxed text-[#4B463F]">
                      {p.summary}
                    </p>

                    <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl border border-[#ECE6DA] bg-[#F8F6F1] p-3 text-[12px]">
                      <div>
                        <span className="block text-[10.5px] font-medium text-[#787166]">
                          Early months
                        </span>
                        <span className="font-mono font-semibold text-[#181614]">
                          {p.incomeRangeInr.earlyMonths}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10.5px] font-medium text-[#787166]">
                          Once steady
                        </span>
                        <span className="font-mono font-semibold text-[#1D6A54]">
                          {p.incomeRangeInr.established}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {p.flexibilityTag && (
                        <span className="rounded-md bg-[#F1EDE4] px-2.5 py-1 text-[11.5px] font-medium text-[#4B463F]">
                          {p.flexibilityTag}
                        </span>
                      )}
                      {p.demandTag && (
                        <span className="rounded-md bg-[#F1EDE4] px-2.5 py-1 text-[11.5px] font-medium text-[#4B463F]">
                          {p.demandTag}
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex items-center gap-1.5 text-[12px] text-[#787166]">
                      <Wallet className="h-3.5 w-3.5 shrink-0" />
                      <span>Start cost: {p.startupCapitalInr}</span>
                    </div>

                    {isExpanded && (
                      <div className="mt-4 space-y-3 border-t border-[#ECE6DA] pt-3.5 text-[12.5px]">
                        <div>
                          <span className="block font-semibold text-[#181614]">Typical day</span>
                          <p className="mt-0.5 text-[#4B463F]">{p.dayInLife}</p>
                        </div>
                        {p.aiResilience && (
                          <div>
                            <span className="block font-semibold text-[#1D6A54]">
                              Why it stays relevant
                            </span>
                            <p className="mt-0.5 text-[#4B463F]">{p.aiResilience}</p>
                          </div>
                        )}
                        <div>
                          <span className="block font-semibold text-[#8A5A0A]">Watch out for</span>
                          <p className="mt-0.5 text-[#4B463F]">{p.biggestTrap}</p>
                        </div>
                        {p.sources.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {p.sources.map((src, i) => (
                              <a
                                key={`${src.url}-${i}`}
                                href={src.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-full border border-[#DDD5C5] bg-[#F8F6F1] px-2.5 py-1 text-[11px] font-medium text-[#4B463F] hover:border-[#181614]/40 hover:text-[#181614]"
                              >
                                <span>{extractDomain(src.url)}</span>
                                <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="mt-4 flex items-center gap-2 border-t border-[#EFEAE0] pt-4 sm:mt-auto sm:border-0 sm:pt-5">
                      <button
                        type="button"
                        onClick={() => toggleExpanded(p.id)}
                        aria-expanded={isExpanded}
                        className="inline-flex h-10 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-full border border-[#CFC5B3] bg-[#F1EDE4] px-3.5 text-[12.5px] font-semibold text-[#181614] transition-colors hover:bg-[#E5DFD2] sm:h-9 cursor-pointer"
                      >
                        <span>{isExpanded ? 'Less' : 'Details'}</span>
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5 text-[#524D45]" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 text-[#524D45]" />
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(startingPathId)}
                        onClick={() => handleCommitPath(p.id)}
                        className="inline-flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#181614] px-3.5 text-[12.5px] font-semibold text-[#FAF8F4] transition-colors hover:bg-[#2E2B27] disabled:opacity-60 sm:h-9 cursor-pointer"
                      >
                        {isStarting ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E5B24C]" />
                            Opening...
                          </>
                        ) : (
                          <>
                            <span className="truncate">Commit to this path</span>
                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#E5B24C]" />
                          </>
                        )}
                      </button>
                    </div>
                  </EditorialCard>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export function BottomGoalBridge() {
  return (
    <div className="mt-7 flex flex-col items-stretch justify-center gap-2.5 sm:mt-8 sm:flex-row sm:items-center sm:gap-3">
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#181614] px-6 text-[14px] font-semibold text-[#FAF8F4] transition-colors hover:bg-[#2E2B27] cursor-pointer"
      >
        Describe your goal now
        <ArrowRight className="h-4 w-4 text-[#E5B24C]" />
      </button>
      <a
        href="#preview"
        className="inline-flex h-11 items-center justify-center rounded-full border border-[#D3CAB9] bg-white px-6 text-[14px] font-medium text-[#181614] transition-colors hover:bg-[#F1EDE4]"
      >
        See a sample journey
      </a>
    </div>
  );
}
