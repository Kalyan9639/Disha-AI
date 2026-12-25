import { NextResponse } from 'next/server';
import { isClerkConfigured } from '@/lib/auth';
import { isSarvamConfigured } from '@/lib/sarvam';

export async function GET() {
  return NextResponse.json({
    ok: true,
    sarvamConfigured: isSarvamConfigured(),
    tavilyConfigured: Boolean(process.env.TAVILY_API_KEY?.trim()),
    clerkConfigured: isClerkConfigured(),
  });
}
