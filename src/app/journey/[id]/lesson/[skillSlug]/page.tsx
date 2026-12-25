import { auth } from '@clerk/nextjs/server';
import Link from 'next/link';
import { Suspense } from 'react';
import { LessonReaderClient } from '@/components/LessonReaderClient';
import { isClerkConfigured } from '@/lib/auth';

export default async function LessonPage({
  params,
}: {
  params: Promise<{ id: string; skillSlug: string }>;
}) {
  if (!isClerkConfigured()) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-bold text-[#181614]">Sign-in unavailable</h1>
        <p className="mt-3 text-[14px] text-[#524D45]">
          Saved lessons are temporarily unavailable right now.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex h-10 items-center rounded-full bg-[#1E4D3B] px-5 text-[13px] font-semibold text-[#F7F4ED]"
        >
          Back to home
        </Link>
      </div>
    );
  }

  await auth.protect();
  const { id, skillSlug } = await params;

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-6 py-16">
          <div className="h-12 w-72 animate-pulse rounded-lg bg-[#EFEAE0]" />
        </div>
      }
    >
      <LessonReaderClient journeyId={id} skillSlug={skillSlug} />
    </Suspense>
  );
}
