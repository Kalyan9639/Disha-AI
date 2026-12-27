'use client';

import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  Lock,
  X,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { LanguageSelector } from './LanguageSelector';
import { VoiceRecorderButton } from './VoiceRecorderButton';
import type { CareerPath } from '@/lib/db/types';
import type { LangStyleKey } from '@/lib/languages';
import { GOAL_PRESETS } from '@/lib/presets';
import { cn, extractDomain } from '@/lib/utils';

export function NewGoalModal({
  open,
  onClose,
  onCommitted,
}: {
  open: boolean;
  onClose: () => void;
  onCommitted?: (journeyId: string) => void;
}) {
  const router = useRouter();
  const [goalText, setGoalText] = useState('');
  const [preferredLang, setPreferredLang] = useState<LangStyleKey>('en-IN');
  const [searching, setSearching] = useState(false);
  const [committingId, setCommittingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [journeyId, setJourneyId] = useState<string | null>(null);
  const [paths, setPaths] = useState<CareerPath[]>([]);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());

  function toggleExpanded(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  if (!open) return null;

  function resetAndClose() {
    setGoalText('');
    setError(null);
    setJourneyId(null);
    setPaths([]);
    setExpandedIds(new Set());
    setSearching(false);
    setCommittingId(null);
    onClose();
  }

  async function handleExplore(overrideGoal?: string) {
    const finalGoal = (overrideGoal ?? goalText).trim();
    if (finalGoal.length < 10) {
      setError('Describe your freedom and income goal in at least 10 characters.');
      return;
    }
    setError(null);
    setSearching(true);
    try {
      const res = await fetch('/api/paths', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goalText: finalGoal, preferredLang }),
      });
      const data = (await res.json()) as {
        error?: string;
        journeyId?: string | null;
        paths?: CareerPath[];
      };
      if (!res.ok || !data.journeyId || !data.paths?.length) {
        throw new Error(data.error || 'Could not generate paths for this goal.');
      }
      setGoalText(finalGoal);
      setJourneyId(data.journeyId);
      setPaths(data.paths);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSearching(false);
    }
  }

  async function handleCommit(pathId: string) {
    if (!journeyId) return;
    setCommittingId(pathId);
    setError(null);
    try {
      const res = await fetch('/api/roadmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ journeyId, pathId }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not build roadmap.');
      }
      const targetId = journeyId;
      resetAndClose();
      onCommitted?.(targetId);
      router.push(`/journey/${targetId}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not commit to this path.');
      setCommittingId(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#181614]/45 p-0 backdrop-blur-xs sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Start a new goal"
    >
      <div className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-[1.5rem] border border-[#E4DDD0] bg-[#F7F4ED] shadow-[0_30px_90px_-20px_rgba(24,22,20,0.35)] sm:max-h-[90vh] sm:rounded-[1.5rem]">
        {/* Mobile bottom-sheet grab handle */}
        <div className="flex justify-center bg-white pt-2 sm:hidden" aria-hidden>
          <span className="h-1 w-10 rounded-full bg-[#D8D0C0]" />
        </div>
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E4DDD0] bg-white px-4 py-3.5 sm:items-center sm:px-6 sm:py-4">
          <div className="min-w-0">
            <h2 className="font-display text-[17px] font-bold text-[#181614] sm:text-[18px]">
              {paths.length === 0 ? 'Start a new goal' : 'Commit to one path'}
            </h2>
            <p className="mt-0.5 text-[12px] leading-snug text-[#787166] sm:text-[12.5px]">
              {paths.length === 0
                ? 'Explore up to 10 realistic paths right inside your workspace.'
                : 'Choose the single path you want to master. The rest stay saved as read-only history.'}
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E4DDD0] bg-[#F7F4ED] text-[#524D45] hover:bg-[#EFEAE0] sm:h-8 sm:w-8 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
          {paths.length === 0 ? (
            <div className="mx-auto max-w-2xl">
              <div className="editorial-card rounded-2xl p-3.5">
                <textarea
                  value={goalText}
                  onChange={(e) => setGoalText(e.target.value)}
                  rows={4}
                  placeholder='Example: "I live in a Tier-2 city and want ₹75,000+ per month doing practical work with real freedom."'
                  className="w-full resize-none bg-transparent px-1.5 py-1.5 text-[14.5px] leading-relaxed text-[#181614] placeholder:text-[#8E8679] outline-none sm:px-2.5 sm:py-2 sm:text-[15px]"
                />
                <div className="mt-2.5 flex flex-col gap-2.5 border-t border-[#ECE6DA] pt-3 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <VoiceRecorderButton
                      languageKey={preferredLang}
                      size="sm"
                      label="Speak goal"
                      onTranscript={(text) =>
                        setGoalText((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text))
                      }
                      onError={(msg) => setError(msg)}
                      disabled={searching}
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
                    onClick={() => void handleExplore()}
                    disabled={searching}
                    className="inline-flex h-10 w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#181614] px-5 text-[13px] font-semibold text-[#FAF8F4] hover:bg-[#2E2B27] disabled:opacity-60 sm:h-9 sm:w-auto cursor-pointer"
                  >
                    {searching ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Searching...
                      </>
                    ) : (
                      <>
                        Find options
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {GOAL_PRESETS.slice(0, 3).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={searching}
                    onClick={() => void handleExplore(preset.goal)}
                    className="rounded-full border border-[#DDD5C5] bg-white px-3.5 py-1.5 text-[12px] font-medium text-[#4B463F] hover:border-[#1E4D3B]/45 cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-xl border border-[#E7D099] bg-[#FDF4DE] px-4 py-3 text-[13px] text-[#6E4909]">
                <Lock className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Once you commit to one path below, your roadmap and lessons unlock strictly for that path. Remaining path names are kept in this goal&apos;s history only.
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {paths.map((p) => {
                  const busy = committingId === p.id;
                  const isExpanded = expandedIds.has(p.id);
                  return (
                    <div
                      key={p.id}
                      className="flex flex-col rounded-2xl border border-[#E4DDD0] bg-white p-4"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                        <span
                          className={cn(
                            'rounded-full px-2.5 py-0.5 whitespace-nowrap',
                            p.workStyle === 'self_reliant'
                              ? 'bg-[#E6F1EB] text-[#1E4D3B]'
                              : 'bg-[#EFEAE0] text-[#4B463F]'
                          )}
                        >
                          {p.workStyle === 'self_reliant'
                            ? 'Self-reliant'
                            : p.workStyle === 'hybrid'
                              ? 'Hybrid'
                              : 'Flexible job'}
                        </span>
                        <span className="font-mono text-[#787166]">{p.rampUpMonths}</span>
                      </div>
                      <h3 className="mt-2.5 font-display text-[16px] font-bold text-[#181614]">
                        {p.title}
                      </h3>
                      <p className="mt-1 text-[12.5px] font-medium text-[#1E4D3B]">{p.tagline}</p>
                      <p className="mt-2 text-[13px] leading-relaxed text-[#4B463F]">{p.summary}</p>
                      <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-[#F8F6F1] p-2.5 text-[11.5px] font-mono text-[#524D45]">
                        <span>
                          <span className="block font-sans text-[10px] text-[#787166]">Early</span>
                          {p.incomeRangeInr.earlyMonths}
                        </span>
                        <span className="font-semibold text-[#1E4D3B]">
                          <span className="block font-sans text-[10px] font-normal text-[#787166]">Steady</span>
                          {p.incomeRangeInr.established}
                        </span>
                      </div>
                      {isExpanded && (
                        <div className="mt-3 space-y-2 border-t border-[#ECE6DA] pt-3 text-[12.5px]">
                          {p.dayInLife && (
                            <p className="text-[#4B463F]">
                              <strong className="text-[#181614]">Typical day:</strong> {p.dayInLife}
                            </p>
                          )}
                          {p.biggestTrap && (
                            <p className="text-[#4B463F]">
                              <strong className="text-[#8A5A0A]">Watch out for:</strong> {p.biggestTrap}
                            </p>
                          )}
                        </div>
                      )}
                      {p.sources.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {p.sources.slice(0, 2).map((s, idx) => (
                            <a
                              key={`${s.url}-${idx}`}
                              href={s.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-full bg-[#F7F4ED] px-2 py-0.5 text-[10.5px] text-[#524D45] hover:text-[#1E4D3B]"
                            >
                              {extractDomain(s.url)}
                              <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          ))}
                        </div>
                      )}
                      <div className="mt-4 flex items-center gap-2 border-t border-[#EFEAE0] pt-3">
                        <button
                          type="button"
                          onClick={() => toggleExpanded(p.id)}
                          aria-expanded={isExpanded}
                          className="inline-flex h-10 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#CFC5B3] bg-[#F1EDE4] px-3.5 text-[12px] font-semibold text-[#181614] hover:bg-[#E5DFD2] sm:h-9 cursor-pointer"
                        >
                          {isExpanded ? 'Less' : 'Details'}
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5 text-[#524D45]" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5 text-[#524D45]" />
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(committingId)}
                          onClick={() => void handleCommit(p.id)}
                          className="inline-flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#181614] px-3.5 text-[12.5px] font-semibold text-[#FAF8F4] hover:bg-[#2E2B27] disabled:opacity-60 sm:h-9 cursor-pointer"
                        >
                          {busy ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E5B24C]" />
                              Building...
                            </>
                          ) : (
                            <>
                              <span className="truncate">Commit &amp; build</span>
                              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#E5B24C]" />
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#E8BFAE] bg-[#FBEDE7] px-4 py-3 text-[13px] text-[#8E351A]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
