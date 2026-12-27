'use client';

import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Flag,
  Loader2,
  Lock,
  Sparkles,
  Wrench,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { AppShell } from './AppShell';
import { EditorialCard } from './ui/motion-primitives';
import type { JourneyRecord, RoadmapModule, RoadmapRecord, SkillNoteRecord } from '@/lib/db/types';
import { cn } from '@/lib/utils';

const STAGE_NAMES: Record<1 | 2 | 3 | 4, { title: string; subtitle: string }> = {
  1: { title: 'Foundations & Setup', subtitle: 'Pick one clear niche, offer, and manual workspace.' },
  2: { title: 'Hands-on Craft & Execution', subtitle: 'Build real practical competence step by step.' },
  3: { title: 'Real-World Proof & Selling', subtitle: 'Handle outreach, calls, objections, and pricing calmly.' },
  4: { title: 'First Income & Repeatable System', subtitle: 'Deliver cleanly and turn one win into steady monthly income.' },
};

export function JourneyWorkspaceClient({ journeyId }: { journeyId: string }) {
  const [journey, setJourney] = useState<JourneyRecord | null>(null);
  const [roadmap, setRoadmap] = useState<RoadmapRecord | null>(null);
  const [notes, setNotes] = useState<SkillNoteRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [committingId, setCommittingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'roadmap' | 'history'>('roadmap');
  const [expandedPathIds, setExpandedPathIds] = useState<Set<string>>(() => new Set());
  const [error, setError] = useState<string | null>(null);

  function toggleExpandedPath(id: string) {
    setExpandedPathIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const res = await fetch(`/api/journeys/${journeyId}`);
        const data = (await res.json()) as {
          error?: string;
          journey?: JourneyRecord;
          roadmap?: RoadmapRecord | null;
          notes?: SkillNoteRecord[];
        };
        if (!res.ok || !data.journey) {
          throw new Error(data.error || 'Could not load journey.');
        }
        if (!mounted) return;
        setJourney(data.journey);
        setRoadmap(data.roadmap ?? null);
        setNotes(data.notes ?? []);
      } catch (err: unknown) {
        if (mounted) setError(err instanceof Error ? err.message : 'Failed to load roadmap.');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void load();
    return () => {
      mounted = false;
    };
  }, [journeyId]);

  async function commitOnePath(pathId: string) {
    if (!journey) return;
    setCommittingId(pathId);
    setError(null);
    try {
      const res = await fetch('/api/roadmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ journeyId: journey.id, pathId }),
      });
      const data = (await res.json()) as {
        error?: string;
        roadmap?: RoadmapRecord;
        notes?: SkillNoteRecord[];
      };
      if (!res.ok || !data.roadmap) {
        throw new Error(data.error || 'Could not build roadmap.');
      }
      setJourney((prev) => (prev ? { ...prev, activePathId: pathId } : prev));
      setRoadmap(data.roadmap);
      setNotes(data.notes ?? []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to lock path.');
    } finally {
      setCommittingId(null);
    }
  }

  const stages = useMemo(() => {
    if (!roadmap) return [];
    const grouped = new Map<1 | 2 | 3 | 4, RoadmapModule[]>();
    roadmap.modules.forEach((m, idx) => {
      const p: 1 | 2 | 3 | 4 =
        m.phase === 1 || m.phase === 2 || m.phase === 3 || m.phase === 4
          ? m.phase
          : ((Math.min(4, Math.floor((idx / Math.max(1, roadmap.modules.length)) * 4) + 1)) as 1 | 2 | 3 | 4);
      const list = grouped.get(p) ?? [];
      list.push(m);
      grouped.set(p, list);
    });
    return ([1, 2, 3, 4] as const)
      .filter((p) => (grouped.get(p)?.length ?? 0) > 0)
      .map((p) => ({ stage: p, meta: STAGE_NAMES[p], items: grouped.get(p)! }));
  }, [roadmap]);

  const doneSet = new Set(notes.filter((n) => n.completed).map((n) => n.skillSlug));
  const completedCount = roadmap
    ? roadmap.modules.filter((m) => doneSet.has(m.skillSlug)).length
    : 0;
  const totalCount = roadmap?.modules.length ?? 0;
  const activePath = journey?.paths.find((p) => p.id === journey.activePathId) ?? null;
  const unselectedPaths =
    journey && journey.activePathId
      ? journey.paths.filter((p) => p.id !== journey.activePathId)
      : [];

  return (
    <AppShell totalXp={journey?.xpTotal ?? 0}>
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-12">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24">
            <Loader2 className="h-6 w-6 animate-spin text-[#B87914]" />
            <p className="mt-3 text-[13.5px] text-[#524D45]">Loading your roadmap...</p>
          </div>
        ) : !journey ? (
          <div className="editorial-card mx-auto max-w-md rounded-2xl p-8 text-center">
            <h1 className="font-display text-xl font-bold text-[#181614]">Journey not found</h1>
            <p className="mt-2 text-[13.5px] text-[#524D45]">{error || 'Return to your journeys.'}</p>
            <Link
              href="/dashboard"
              className="mt-5 inline-flex h-9 items-center rounded-full bg-[#181614] px-5 text-[13px] font-semibold text-[#FAF8F4]"
            >
              Back to dashboard
            </Link>
          </div>
        ) : !journey.activePathId || !roadmap ? (
          /* ONE-TIME PATH COMMIT PICKER */
          <div className="space-y-6">
            <div className="border-b border-[#E5DFD2] pb-6">
              <span className="inline-flex items-center rounded-full border border-[#EAD4A2] bg-[#FDF4DF] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#8A5A0A]">
                One-time selection
              </span>
              <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[#181614] sm:text-3xl">
                Choose the 1 path to master
              </h1>
              <p className="mt-2 max-w-2xl text-[14.5px] text-[#524D45]">
                Goal: &ldquo;{journey.goalText}&rdquo;. Once you commit, your roadmap unlocks strictly for that path. The other {Math.max(0, journey.paths.length - 1)} path names stay saved as read-only history.
              </p>
            </div>

            {error && (
              <div className="rounded-xl border border-[#EABAB5] bg-[#FCECEB] px-4 py-3 text-[13px] text-[#9A2D23]">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {journey.paths.map((p) => {
                const busy = committingId === p.id;
                const isExpanded = expandedPathIds.has(p.id);
                return (
                  <EditorialCard key={p.id} className="flex flex-col p-5">
                    <span className="self-start rounded-full border border-[#BBE0D3] bg-[#E7F4EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1D6A54]">
                      {p.workStyle === 'self_reliant'
                        ? 'Self-reliant'
                        : p.workStyle === 'hybrid'
                          ? 'Hybrid'
                          : 'Flexible job'}
                    </span>
                    <h2 className="mt-2.5 font-display text-[17px] font-bold text-[#181614]">
                      {p.title}
                    </h2>
                    <p className="mt-1 text-[13px] font-medium text-[#8A5A0A]">{p.tagline}</p>
                    <p className="mt-2 text-[13.5px] text-[#4B463F]">{p.summary}</p>
                    <p className="mt-3 font-mono text-[12px] text-[#524D45]">
                      Early {p.incomeRangeInr.earlyMonths} · Steady {p.incomeRangeInr.established}
                    </p>
                    {isExpanded && (
                      <div className="mt-3 space-y-2 border-t border-[#ECE6DA] pt-3 text-[12.5px]">
                        {p.dayInLife && (
                          <p className="text-[#4B463F]">
                            <strong className="text-[#181614]">Typical day:</strong> {p.dayInLife}
                          </p>
                        )}
                        {p.aiResilience && (
                          <p className="text-[#4B463F]">
                            <strong className="text-[#1D6A54]">Why it stays relevant:</strong>{' '}
                            {p.aiResilience}
                          </p>
                        )}
                        {p.biggestTrap && (
                          <p className="text-[#4B463F]">
                            <strong className="text-[#8A5A0A]">Watch out for:</strong> {p.biggestTrap}
                          </p>
                        )}
                      </div>
                    )}
                    <div className="mt-auto flex items-center gap-2 border-t border-[#EFEAE0] pt-4">
                      <button
                        type="button"
                        onClick={() => toggleExpandedPath(p.id)}
                        aria-expanded={isExpanded}
                        className="inline-flex h-10 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#CFC5B3] bg-[#F1EDE4] px-3.5 text-[12.5px] font-semibold text-[#181614] hover:bg-[#E5DFD2] sm:h-9.5 cursor-pointer"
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
                        onClick={() => void commitOnePath(p.id)}
                        className="inline-flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#181614] px-4 text-[13px] font-semibold text-[#FAF8F4] hover:bg-[#2E2B27] disabled:opacity-60 sm:h-9.5 cursor-pointer"
                      >
                        {busy ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E5B24C]" />
                            Building roadmap...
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
        ) : (
          /* LOCKED DEDICATED ROADMAP WITH CLEAN 2-TAB SWITCHER */
          <div className="space-y-7">
            <header className="editorial-card rounded-3xl p-5 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BBE0D3] bg-[#E7F4EF] px-3 py-1 text-[12px] font-semibold text-[#1D6A54]">
                  <Lock className="h-3 w-3" />
                  Committed path
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAD4A2] bg-[#FDF4DF] px-3 py-1 font-mono text-[12px] font-semibold text-[#8A5A0A]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {journey.xpTotal} XP
                </span>
              </div>

              <h1 className="mt-4 font-display text-[1.7rem] font-extrabold leading-[1.15] tracking-tight text-[#181614] sm:text-[2.3rem]">
                {roadmap.pathTitle}
              </h1>
              <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#4B463F]">
                {roadmap.summary}
              </p>

              <p className="mt-3 text-[13px] text-[#787166]">
                Goal: &ldquo;{journey.goalText}&rdquo;
              </p>

              <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#ECE6DA] pt-5 sm:grid-cols-3">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#787166]">
                    Progress
                  </span>
                  <div className="mt-1.5 flex items-center gap-3">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#EFEAE0]">
                      <div
                        className="h-full rounded-full bg-[#1D6A54] transition-all"
                        style={{
                          width: `${totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0}%`,
                        }}
                      />
                    </div>
                    <span className="font-mono text-[12px] font-semibold text-[#181614]">
                      {completedCount}/{totalCount}
                    </span>
                  </div>
                </div>
                {activePath && (
                  <>
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#787166]">
                        Target income range
                      </span>
                      <p className="mt-1 font-mono text-[13px] font-semibold text-[#1D6A54]">
                        {activePath.incomeRangeInr.earlyMonths} → {activePath.incomeRangeInr.established}
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#787166]">
                        Typical ramp-up
                      </span>
                      <p className="mt-1 font-mono text-[13px] font-semibold text-[#181614]">
                        {activePath.rampUpMonths}
                      </p>
                    </div>
                  </>
                )}
              </div>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                {roadmap.modules[0] && (
                  <Link
                    href={`/journey/${journey.id}/lesson/${
                      (roadmap.modules.find((m) => !doneSet.has(m.skillSlug)) ?? roadmap.modules[0]).skillSlug
                    }`}
                    className="inline-flex h-10.5 w-full items-center justify-center gap-2 rounded-full bg-[#181614] px-5 text-[13.5px] font-semibold text-[#FAF8F4] hover:bg-[#2E2B27] sm:h-10 sm:w-auto"
                  >
                    {completedCount > 0 ? 'Continue next lesson' : 'Start Lesson 1'}
                    <ArrowRight className="h-4 w-4 text-[#E5B24C]" />
                  </Link>
                )}

                {/* Clean 2-tab switcher so archived options never clutter the sidebar or main list */}
                <div className="grid w-full grid-cols-2 rounded-full border border-[#DDD5C5] bg-[#F8F6F1] p-1 text-[12.5px] sm:inline-flex sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setActiveTab('roadmap')}
                    className={cn(
                      'rounded-full px-3 py-1.5 font-semibold transition-colors whitespace-nowrap sm:px-3.5 sm:py-1 cursor-pointer',
                      activeTab === 'roadmap'
                        ? 'bg-[#181614] text-[#FAF8F4]'
                        : 'text-[#524D45] hover:text-[#181614]'
                    )}
                  >
                    Roadmap ({totalCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('history')}
                    className={cn(
                      'rounded-full px-3 py-1.5 font-semibold transition-colors whitespace-nowrap sm:px-3.5 sm:py-1 cursor-pointer',
                      activeTab === 'history'
                        ? 'bg-[#181614] text-[#FAF8F4]'
                        : 'text-[#524D45] hover:text-[#181614]'
                    )}
                  >
                    Saved options ({unselectedPaths.length})
                  </button>
                </div>
              </div>
            </header>

            {error && (
              <div className="rounded-xl border border-[#EABAB5] bg-[#FCECEB] px-4 py-3 text-[13px] text-[#9A2D23]">
                {error}
              </div>
            )}

            {activeTab === 'roadmap' ? (
              <div className="space-y-8">
                {stages.map((group) => (
                  <section key={group.stage} className="space-y-3">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono text-[11.5px] font-semibold text-[#B87914]">
                        0{group.stage}
                      </span>
                      <div>
                        <h2 className="font-display text-[19px] font-bold text-[#181614]">
                          {group.meta.title}
                        </h2>
                        <p className="text-[13.5px] text-[#524D45]">{group.meta.subtitle}</p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {group.items.map((mod) => {
                        const done = doneSet.has(mod.skillSlug);
                        const isMilestone = mod.moduleType === 'milestone';
                        return (
                          <Link
                            key={mod.skillSlug}
                            href={`/journey/${journey.id}/lesson/${mod.skillSlug}`}
                            className="editorial-card group block rounded-2xl p-5 transition-all hover:-translate-y-0.5 hover:border-[#B87914]/50"
                          >
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                              <div className="flex items-start gap-3.5 min-w-0">
                                <span
                                  className={cn(
                                    'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                                    done
                                      ? 'bg-[#E7F4EF] text-[#1D6A54]'
                                      : isMilestone
                                        ? 'bg-[#FDF4DF] text-[#9A6310]'
                                        : 'bg-[#F1EDE4] text-[#524D45]'
                                  )}
                                >
                                  {done ? (
                                    <CheckCircle2 className="h-4.5 w-4.5" />
                                  ) : isMilestone ? (
                                    <Flag className="h-4 w-4" />
                                  ) : (
                                    <BookOpen className="h-4 w-4" />
                                  )}
                                </span>

                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                                    <span className="font-mono text-[#787166]">
                                      Lesson {String(mod.order).padStart(2, '0')}
                                    </span>
                                    <span
                                      className={cn(
                                        'rounded-full px-2 py-0.5',
                                        isMilestone
                                          ? 'border border-[#EAD4A2] bg-[#FDF4DF] text-[#8A5A0A]'
                                          : 'bg-[#F1EDE4] text-[#524D45]'
                                      )}
                                    >
                                      {isMilestone ? 'Hands-on milestone' : 'Foundation'}
                                    </span>
                                    <span className="inline-flex items-center gap-1 font-mono text-[#787166]">
                                      <Clock className="h-3 w-3" />
                                      {mod.estimatedMinutes}m
                                    </span>
                                  </div>

                                  <h3 className="mt-1.5 font-display text-[17px] font-bold text-[#181614] group-hover:text-[#8A5A0A]">
                                    {mod.title}
                                  </h3>
                                  <p className="mt-1 text-[13.5px] leading-relaxed text-[#4B463F]">
                                    {mod.outcome}
                                  </p>

                                  {mod.manualDeliverable && (
                                    <p className="mt-2.5 rounded-xl bg-[#F8F6F1] px-3 py-2 text-[12.5px] text-[#4B463F]">
                                      <strong className="text-[#181614]">Manual task:</strong>{' '}
                                      {mod.manualDeliverable}
                                    </p>
                                  )}

                                  {mod.toolsNeeded && mod.toolsNeeded.length > 0 && (
                                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11.5px] text-[#787166]">
                                      <Wrench className="h-3 w-3" />
                                      {mod.toolsNeeded.join(' · ')}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <span className="inline-flex shrink-0 items-center justify-end gap-1 border-t border-[#EFEAE0] pt-3 text-[13px] font-semibold text-[#181614] group-hover:text-[#8A5A0A] sm:self-center sm:border-0 sm:pt-0">
                                {done ? 'Review' : 'Open lesson'}
                                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                              </span>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            ) : (
              <section className="editorial-card rounded-2xl p-6">
                <div className="flex items-center gap-2 text-[14px] font-bold text-[#181614]">
                  <Lock className="h-4 w-4 text-[#8A5A0A]" />
                  Other paths found for this goal (read-only history)
                </div>
                <p className="mt-1 text-[13px] text-[#524D45]">
                  These options stay saved so you remember what else was available. Start a New goal from the sidebar anytime to explore another direction.
                </p>
                {unselectedPaths.length === 0 ? (
                  <p className="mt-4 text-[13px] text-[#787166]">No other paths archived.</p>
                ) : (
                  <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {unselectedPaths.map((p) => (
                      <div
                        key={p.id}
                        className="rounded-xl border border-[#E5DFD2] bg-[#F8F6F1] p-4"
                      >
                        <p className="text-[14px] font-semibold text-[#181614]">{p.title}</p>
                        <p className="mt-1 text-[12px] text-[#524D45]">{p.tagline}</p>
                        <p className="mt-2 font-mono text-[11px] text-[#787166]">
                          {p.incomeRangeInr.established}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
