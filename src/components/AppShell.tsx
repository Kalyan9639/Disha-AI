'use client';

import { UserButton } from '@clerk/nextjs';
import {
  Compass,
  Headphones,
  Menu,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { BrandLogo } from './BrandLogo';
import { NewGoalModal } from './NewGoalModal';
import type { JourneyRecord } from '@/lib/db/types';
import { cn } from '@/lib/utils';

/**
 * Calm, 3-zone Quiet-Chrome Sidebar Workspace:
 * 1. Brand (opens /) + Single primary "+ New goal" button
 * 2. Core global destinations: My Journeys (/dashboard) & Audio Library (/library)
 * 3. Compact Recent Journeys list (max 6) — keeps lesson trees & archived paths out of sidebar clutter!
 */
export function AppShell({
  children,
  journeys: initialJourneys,
  totalXp: explicitXp,
  onJourneyCreated,
}: {
  children: ReactNode;
  journeys?: JourneyRecord[];
  totalXp?: number;
  onJourneyCreated?: (journeyId: string) => void;
}) {
  const pathname = usePathname();
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [fetchedJourneys, setFetchedJourneys] = useState<JourneyRecord[]>([]);

  // Lock body scroll & close mobile drawer on Escape
  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [drawerOpen]);

  // Only fetch lightly when parent didn't pass journeys (e.g. /library & /journey/*)
  useEffect(() => {
    if (initialJourneys) return;
    let active = true;
    fetch('/api/journeys')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { journeys?: JourneyRecord[] } | null) => {
        if (active && d?.journeys) setFetchedJourneys(d.journeys);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [initialJourneys]);

  const sidebarJourneys = initialJourneys ?? fetchedJourneys;

  const totalXp =
    explicitXp ?? sidebarJourneys.reduce((sum, j) => sum + (j.xpTotal || 0), 0);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#F1EDE4] text-[#181614]">
      {/* Zone 1: Brand (opens landing page /) */}
      <div className="flex h-16 items-center justify-between border-b border-[#E5DFD2] px-5">
        <Link
          href="/"
          onClick={() => setDrawerOpen(false)}
          className="transition-opacity hover:opacity-80"
          title="Open SelfBuilt home"
        >
          <BrandLogo />
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#524D45] hover:bg-[#E5DFD2] lg:hidden cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Zone 2: Single "+ New goal" CTA + Clean 2-Item Core Nav + Compact Recent Journeys */}
      <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-6">
        <button
          type="button"
          onClick={() => {
            setDrawerOpen(false);
            setModalOpen(true);
          }}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#181614] px-4 text-[13.5px] font-semibold text-[#FAF8F4] shadow-[0_6px_14px_-6px_rgba(24,22,20,0.4)] transition-all hover:bg-[#2E2B27] cursor-pointer"
        >
          <Plus className="h-4 w-4 text-[#E5B24C]" />
          New goal
        </button>

        <nav className="space-y-1">
          <Link
            href="/dashboard"
            onClick={() => setDrawerOpen(false)}
            className={cn(
              'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-colors',
              pathname === '/dashboard'
                ? 'bg-white font-semibold text-[#181614] shadow-[0_1px_3px_rgba(24,22,20,0.06)]'
                : 'text-[#524D45] hover:bg-white/60 hover:text-[#181614]'
            )}
          >
            <Compass
              className={cn(
                'h-4 w-4',
                pathname === '/dashboard' ? 'text-[#B87914]' : 'text-[#787166]'
              )}
            />
            My journeys
          </Link>

          <Link
            href="/library"
            onClick={() => setDrawerOpen(false)}
            className={cn(
              'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-colors',
              pathname === '/library'
                ? 'bg-white font-semibold text-[#181614] shadow-[0_1px_3px_rgba(24,22,20,0.06)]'
                : 'text-[#524D45] hover:bg-white/60 hover:text-[#181614]'
            )}
          >
            <Headphones
              className={cn(
                'h-4 w-4',
                pathname === '/library' ? 'text-[#B87914]' : 'text-[#787166]'
              )}
            />
            Audio library
          </Link>
        </nav>

        {/* Compact Recent Journeys (max 6 — zero lesson tree bloat!) */}
        {sidebarJourneys.length > 0 && (
          <div className="space-y-1.5 border-t border-[#E5DFD2] pt-4">
            <span className="block px-3 text-[10.5px] font-semibold uppercase tracking-[0.11em] text-[#847C70]">
              Recent journeys
            </span>
            <div className="space-y-0.5">
              {sidebarJourneys.slice(0, 6).map((j) => {
                const chosen = j.paths.find((p) => p.id === j.activePathId);
                const isActive = pathname?.startsWith(`/journey/${j.id}`);
                return (
                  <Link
                    key={j.id}
                    href={`/journey/${j.id}`}
                    onClick={() => setDrawerOpen(false)}
                    className={cn(
                      'flex items-center gap-2 rounded-xl px-3 py-2 text-[13px] transition-colors',
                      isActive
                        ? 'bg-white font-semibold text-[#181614] shadow-[0_1px_2px_rgba(24,22,20,0.06)]'
                        : 'text-[#524D45] hover:bg-white/55 hover:text-[#181614]'
                    )}
                  >
                    <span
                      className={cn(
                        'h-1.5 w-1.5 shrink-0 rounded-full',
                        isActive ? 'bg-[#B87914]' : 'bg-[#C9C0B1]'
                      )}
                    />
                    <span className="truncate">
                      {chosen ? chosen.title : 'Pick 1 path'}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Zone 3: Calm Account & XP Footer */}
      <div className="flex items-center justify-between border-t border-[#E5DFD2] px-4 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-2.5">
          <UserButton
            appearance={{
              elements: {
                avatarBox: 'h-8 w-8 ring-1 ring-[#D8D0C0]',
              },
            }}
          />
          <span className="text-[12.5px] font-medium text-[#524D45]">Account</span>
        </div>
        <div className="inline-flex items-center gap-1 rounded-full border border-[#EAD4A2] bg-[#FDF4DF] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#8A5A0A]">
          <Sparkles className="h-3 w-3" />
          {totalXp} XP
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8F6F1] text-[#181614]">
      {/* Fixed 252px Left Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:block lg:w-[252px] lg:border-r lg:border-[#E5DFD2]">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#181614]/35 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 h-full w-[264px] border-r border-[#E5DFD2] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-[252px]">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-[#E5DFD2] bg-[#F8F6F1]/92 px-4 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DDD5C5] bg-white text-[#181614] cursor-pointer"
            aria-label="Open menu"
          >
            <Menu className="h-4 w-4" />
          </button>
          <Link href="/" className="shrink-0 transition-opacity hover:opacity-80">
            <BrandLogo />
          </Link>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#181614] text-[#FAF8F4] cursor-pointer"
            aria-label="New goal"
          >
            <Plus className="h-4 w-4 text-[#E5B24C]" />
          </button>
        </header>

        <div className="flex-1">{children}</div>
      </div>

      <NewGoalModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCommitted={onJourneyCreated}
      />
    </div>
  );
}
