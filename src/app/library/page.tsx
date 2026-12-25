import { auth } from '@clerk/nextjs/server';
import Link from 'next/link';
import { Suspense } from 'react';
import { AudioLibraryClient } from '@/components/AudioLibraryClient';
import { isClerkConfigured } from '@/lib/auth';

export default async function LibraryPage() {
  if (!isClerkConfigured()) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-bold text-[#181614]">Sign-in unavailable</h1>
        <Link
          href="/"
          className="mt-6 inline-flex h-10 items-center rounded-full bg-[#181614] px-5 text-[13px] font-semibold text-[#FAF8F4]"
        >
          Back to home
        </Link>
      </div>
    );
  }

  await auth.protect();

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-6 py-16">
          <div className="h-10 w-64 animate-pulse rounded-lg bg-[#EFEAE0]" />
        </div>
      }
    >
      <AudioLibraryClient />
    </Suspense>
  );
}
