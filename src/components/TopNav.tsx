'use client';

import { Show, UserButton } from '@clerk/nextjs';
import { ArrowRight, Compass, Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BrandLogo } from './BrandLogo';

/**
 * Public TopNav — shown only on public pages (/, /sign-in, /sign-up).
 * Signed-in workspace routes (/dashboard, /library, /journey/*) use AppShell.
 */
export function TopNav({ clerkConfigured }: { clerkConfigured: boolean }) {
  const pathname = usePathname();
  const [openOnPath, setOpenOnPath] = useState<string | null>(null);
  const menuOpen = openOnPath === pathname;

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenOnPath(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  if (
    pathname?.startsWith('/dashboard') ||
    pathname?.startsWith('/library') ||
    pathname?.startsWith('/journey')
  ) {
    return null;
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5DFD2] bg-[#F8F6F1]/92 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:h-16 sm:px-6">
        <Link href="/" className="shrink-0 transition-opacity hover:opacity-85">
          <BrandLogo />
        </Link>

        <nav className="hidden items-center gap-7 text-[13.5px] font-medium text-[#524D45] md:flex">
          <Link href="/#how-it-works" className="transition-colors hover:text-[#181614]">
            How it works
          </Link>
          <Link href="/#preview" className="transition-colors hover:text-[#181614]">
            Sample journey
          </Link>
          <Link href="/#why" className="transition-colors hover:text-[#181614]">
            Why SelfBuilt
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {clerkConfigured ? (
            <>
              <Show when="signed-out">
                <Link
                  href="/sign-in"
                  className="hidden text-[13.5px] font-medium text-[#4B463F] transition-colors hover:text-[#181614] sm:inline-block"
                >
                  Sign in
                </Link>
                <Link
                  href="/sign-up"
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#181614] px-3.5 text-[12.5px] font-semibold text-[#FAF8F4] transition-colors hover:bg-[#2E2B27] sm:px-4 sm:text-[13px]"
                >
                  Start free
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Show>
              <Show when="signed-in">
                <Link
                  href="/dashboard"
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#181614] px-3 text-[12.5px] font-semibold text-[#FAF8F4] transition-colors hover:bg-[#2E2B27] sm:px-4 sm:text-[13px]"
                >
                  <Compass className="h-3.5 w-3.5 text-[#E5B24C]" />
                  <span className="sm:hidden">Workspace</span>
                  <span className="hidden sm:inline">Open workspace</span>
                </Link>
                <UserButton
                  appearance={{
                    elements: {
                      avatarBox: 'h-8 w-8 ring-1 ring-[#D8D0C0]',
                    },
                  }}
                />
              </Show>
            </>
          ) : (
            <Link
              href="/sign-in"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#181614] px-3.5 text-[12.5px] font-semibold text-[#FAF8F4] transition-colors hover:bg-[#2E2B27] sm:px-4 sm:text-[13px]"
            >
              Sign in
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}

          {/* Mobile navigation menu toggle */}
          <button
            type="button"
            onClick={() => setOpenOnPath(menuOpen ? null : pathname)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#DDD5C5] bg-white text-[#181614] transition-colors hover:bg-[#EFEAE0] md:hidden cursor-pointer"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Animated Mobile Navigation Drawer */}
      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-[#E5DFD2] bg-[#F8F6F1] md:hidden"
          >
            <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3">
              <Link
                href="/#how-it-works"
                onClick={() => setOpenOnPath(null)}
                className="flex h-11 items-center rounded-xl px-3 text-[14.5px] font-medium text-[#181614] transition-colors hover:bg-[#EFEAE0]"
              >
                How it works
              </Link>
              <Link
                href="/#preview"
                onClick={() => setOpenOnPath(null)}
                className="flex h-11 items-center rounded-xl px-3 text-[14.5px] font-medium text-[#181614] transition-colors hover:bg-[#EFEAE0]"
              >
                Sample journey
              </Link>
              <Link
                href="/#why"
                onClick={() => setOpenOnPath(null)}
                className="flex h-11 items-center rounded-xl px-3 text-[14.5px] font-medium text-[#181614] transition-colors hover:bg-[#EFEAE0]"
              >
                Why SelfBuilt
              </Link>
              {clerkConfigured && (
                <Show when="signed-out">
                  <div className="mt-1 border-t border-[#E5DFD2] pt-2">
                    <Link
                      href="/sign-in"
                      onClick={() => setOpenOnPath(null)}
                      className="flex h-11 items-center justify-between rounded-xl bg-white px-3.5 text-[14px] font-semibold text-[#181614] border border-[#DDD5C5]"
                    >
                      <span>Sign in to saved journeys</span>
                      <ArrowRight className="h-4 w-4 text-[#787166]" />
                    </Link>
                  </div>
                </Show>
              )}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
