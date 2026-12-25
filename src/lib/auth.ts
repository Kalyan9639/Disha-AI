import { auth } from '@clerk/nextjs/server';

/**
 * Checks whether Clerk keys are configured in `.env`.
 */
export function isClerkConfigured(): boolean {
  const pub = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() ?? '';
  const sec = process.env.CLERK_SECRET_KEY?.trim() ?? '';
  return pub.startsWith('pk_') && sec.startsWith('sk_');
}

/**
 * Safely reads the current signed-in Clerk userId in Next.js 16 (always async).
 * Returns null if signed out or if Clerk keys have not been pasted into `.env` yet.
 */
export async function getOptionalUserId(): Promise<string | null> {
  if (!isClerkConfigured()) return null;
  try {
    const { isAuthenticated, userId } = await auth();
    return isAuthenticated && userId ? userId : null;
  } catch {
    return null;
  }
}
