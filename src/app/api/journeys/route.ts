import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getOptionalUserId } from '@/lib/auth';
import { getStore } from '@/lib/db';
import { CareerPathSchema, LangStyleSchema } from '@/lib/schemas';

const ImportJourneySchema = z.object({
  goalText: z.string().trim().min(10).max(1200),
  preferredLang: LangStyleSchema.default('en-IN'),
  paths: z.array(CareerPathSchema).min(1).max(10),
  activePathId: z.string().nullable().optional(),
});

export async function GET() {
  const userId = await getOptionalUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }
  const journeys = await getStore().listJourneys(userId);
  return NextResponse.json({ journeys });
}

export async function POST(req: Request) {
  const userId = await getOptionalUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = ImportJourneySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid journey payload' },
        { status: 400 }
      );
    }

    const journey = await getStore().createJourney({
      userId,
      goalText: parsed.data.goalText,
      preferredLang: parsed.data.preferredLang,
      paths: parsed.data.paths,
      activePathId: parsed.data.activePathId ?? null,
    });

    return NextResponse.json({ journey }, { status: 201 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not save journey' },
      { status: 500 }
    );
  }
}
