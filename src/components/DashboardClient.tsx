'use client';

import { ArrowRight, Compass, Loader2, Lock, Plus, Sparkles, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AppShell } from './AppShell';
import { NewGoalModal } from './NewGoalModal';
import { EditorialCard } from './ui/motion-primitives';
import type { JourneyRecord } from '@/lib/db/types';
import { clearGuestPreview, loadGuestPreview } from '@/lib/guest-cache';

export function DashboardClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const shouldImport = searchParams.get('importGuest') === '1';

  const [journeys, setJourneys] = useState<JourneyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function fetchJourneys() {
    const res = await fetch('/api/journeys');
    if (res.status === 401) {
      router.push('/sign-in');
      return;
    }
    const data = (await res.json()) as { journeys?: JourneyRecord[]; error?: string };
    if (!res.ok) throw new Error(data.error || 'Could not load journeys.');
    setJourneys(data.journeys ?? []);
  }

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      try {
        const guest = shouldImport ? loadGuestPreview() : null;
        if (guest && guest.paths.length > 0) {
          setImporting(true);
          const saveRes = await fetch('/api/journeys', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              goalText: guest.goalText,
              preferredLang: guest.preferredLang,
              paths: guest.paths,
              activePathId: guest.pendingPathId ?? null,
            }),
          });
          if (saveRes.ok) {
            const { journey } = (await saveRes.json()) as { journey: JourneyRecord };
            const pendingPathId = guest.pendingPathId;
            clearGuestPreview();
            if (pendingPathId) {
              await fetch('/api/roadmap', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ journeyId: journey.id, pathId: pendingPathId }),
              }).catch(() => undefined);
            }
            if (active) {
              router.replace(`/journey/${journey.id}`);
              return;
            }
          }
        }

        await fetchJourneys();
      } catch (err: unknown) {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
      } finally {
        if (active) {
          setLoading(false);
          setImporting(false);
        }
      }
    }

    void bootstrap();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldImport]);

  async function handleDelete(id: string) {
    const res = await fetch(`/api/journeys/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setJourneys((prev) => prev.filter((j) => j.id !== id));
    }
  }

  const totalXp = journeys.reduce((sum, j) => sum + j.xpTotal, 0);

  return (
    <AppShell
      journeys={journeys}
      totalXp={totalXp}
      onJourneyCreated={() => void fetchJourneys()}
    >
      <div className="mx-auto max-w-5xl px-4 py-7 sm:px-8 sm:py-12">
        <div className="flex flex-col gap-3 border-b border-[#E5DFD2] pb-6 sm:flex-row sm:items-end sm:justify-between sm:pb-7">
          <div>
            <span className="inline-flex items-center rounded-full border border-[#EAD4A2] bg-[#FDF4DF] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#8A5A0A]">
              Workspace
            </span>
            <h1 className="mt-2 font-display text-[1.75rem] font-extrabold tracking-tight text-[#181614] sm:text-3xl">
              Your saved journeys
            </h1>
            <p className="mt-1.5 text-[14px] text-[#524D45] sm:text-[14.5px]">
              One committed path per goal. Click any journey to open its roadmap.
            </p>
          </div>

          <div className="inline-flex h-9.5 self-start items-center gap-1.5 rounded-full border border-[#EAD4A2] bg-[#FDF4DF] px-4 font-mono text-[12px] font-semibold text-[#8A5A0A] sm:self-auto">
            <Sparkles className="h-3.5 w-3.5" />
            {totalXp} XP earned
          </div>
        </div>

        {importing && (
          <div className="mt-7 flex items-center gap-3 rounded-2xl border border-[#EAD4A2] bg-[#FDF4DF] p-5 text-[14px] font-medium text-[#7D520A]">
            <Loader2 className="h-4 w-4 animate-spin" />
            Saving your goal and building roadmap...
          </div>
        )}

        {error && (
          <div className="mt-7 rounded-xl border border-[#EABAB5] bg-[#FCECEB] p-4 text-[13px] text-[#9A2D23]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-44 animate-pulse rounded-2xl border border-[#E5DFD2] bg-[#EFEAE0]"
              />
            ))}
          </div>
        ) : journeys.length === 0 ? (
          <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D3CAB9] bg-white px-6 py-16 text-center">
            <Compass className="h-9 w-9 text-[#B87914]" />
            <h2 className="mt-4 font-display text-lg font-bold text-[#181614]">
              No journeys yet
            </h2>
            <p className="mt-1.5 max-w-md text-[14px] text-[#524D45]">
              Create your first goal right here, compare realistic options, and lock one path to master step by step.
            </p>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="mt-6 inline-flex h-10 items-center gap-2 rounded-full bg-[#181614] px-5 text-[13.5px] font-semibold text-[#FAF8F4] hover:bg-[#2E2B27] cursor-pointer"
            >
              <Plus className="h-4 w-4 text-[#E5B24C]" />
              Create your first goal
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
            {journeys.map((journey, idx) => {
              const activePath = journey.paths.find((p) => p.id === journey.activePathId);
              const otherCount = Math.max(0, journey.paths.length - (activePath ? 1 : 0));
              const stripeClass =
                idx % 3 === 0
                  ? 'from-[#181614] via-[#4A433B] to-[#C2831A]'
                  : idx % 3 === 1
                    ? 'from-[#1D6A54] via-[#2F856B] to-[#C2831A]'
                    : 'from-[#8A5A0A] via-[#C2831A] to-[#E5B24C]';

              return (
                <EditorialCard
                  key={journey.id}
                  className="group relative flex flex-col overflow-hidden p-0 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B87914]/55 hover:shadow-[0_18px_36px_-20px_rgba(24,22,20,0.2)]"
                >
                  <div className={`h-1 w-full bg-gradient-to-r ${stripeClass}`} />

                  <Link
                    href={`/journey/${journey.id}`}
                    aria-label={`Open roadmap for ${activePath ? activePath.title : journey.goalText}`}
                    className="flex flex-1 flex-col p-5 sm:p-6"
                  >
                    <div className="flex items-start justify-between gap-3 pr-10">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#EAD4A2] bg-[#FDF4DF] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#8A5A0A]">
                          <Sparkles className="h-3 w-3" />
                          {journey.xpTotal} XP
                        </span>
                        {otherCount > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#F2EDE4] px-2.5 py-0.5 text-[11px] font-medium text-[#6B6358]">
                            <Lock className="h-3 w-3" />
                            {otherCount} archived
                          </span>
                        )}
                      </div>
                    </div>

                    <h2 className="mt-3.5 font-display text-[17.5px] font-bold leading-snug text-[#181614] transition-colors group-hover:text-[#8A5A0A] sm:text-[18px]">
                      {activePath ? activePath.title : 'Choose your 1 path'}
                    </h2>

                    <p className="mt-1.5 line-clamp-2 text-[13.5px] leading-relaxed text-[#524D45]">
                      &ldquo;{journey.goalText}&rdquo;
                    </p>

                    <div className="mt-auto flex items-center justify-between border-t border-[#ECE6DA] pt-4">
                      <span className="font-mono text-[11px] text-[#787166]">
                        {new Date(journey.updatedAt).toLocaleDateString('en-IN')}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#181614] transition-transform group-hover:translate-x-0.5 group-hover:text-[#8A5A0A]">
                        {activePath ? 'Open roadmap' : 'Pick 1 path'}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </Link>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      void handleDelete(journey.id);
                    }}
                    aria-label="Delete journey"
                    className="absolute right-3.5 top-4.5 z-10 flex h-8 w-8 items-center justify-center rounded-lg text-[#8E8679] transition-colors hover:bg-[#FCECEB] hover:text-[#9A2D23] sm:right-4 sm:top-5.5 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </EditorialCard>
              );
            })}
          </div>
        )}
      </div>

      <NewGoalModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCommitted={() => void fetchJourneys()}
      />
    </AppShell>
  );
}
