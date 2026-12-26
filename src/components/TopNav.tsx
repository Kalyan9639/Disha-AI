'use client';

import { Show, UserButton } from '@clerk/nextjs';
import { ArrowRight, Compass } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BrandLogo } from './BrandLogo';

/**
 * Public TopNav — shown only on public pages (/, /sign-in, /sign-up).
 * Signed-in workspace routes (/dashboard, /library, /journey/*) use AppShell.
 */
export function TopNav({ clerkConfigured }: { clerkConfigured: boolean }) {
  const pathname = usePathname();

  if (
    pathname?.startsWith('/dashboard') ||
    pathname?.startsWith('/library') ||
    pathname?.startsWith('/journey')
  ) {
    return null;
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5DFD2] bg-[#F8F6F1]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="transition-opacity hover:opacity-85">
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

        <div className="flex items-center gap-3">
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
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#181614] px-4 text-[13px] font-semibold text-[#FAF8F4] transition-colors hover:bg-[#2E2B27]"
                >
                  Start free
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Show>
              <Show when="signed-in">
                <Link
                  href="/dashboard"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#181614] px-4 text-[13px] font-semibold text-[#FAF8F4] transition-colors hover:bg-[#2E2B27]"
                >
                  <Compass className="h-3.5 w-3.5 text-[#E5B24C]" />
                  Open workspace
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
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#181614] px-4 text-[13px] font-semibold text-[#FAF8F4] transition-colors hover:bg-[#2E2B27]"
            >
              Sign in
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
