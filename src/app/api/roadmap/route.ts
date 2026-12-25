import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getOptionalUserId } from '@/lib/auth';
import { getStore, type RoadmapModule } from '@/lib/db';
import { parseListField, parseMarkdownKV, parseMarkdownRecords } from '@/lib/md-parser';
import { callSarvamMarkdown } from '@/lib/sarvam';
import { slugify } from '@/lib/utils';

export const maxDuration = 120;

const RequestSchema = z.object({
  journeyId: z.string().min(1),
  pathId: z.string().min(1),
});

const PHASE_TITLES: Record<1 | 2 | 3 | 4, string> = {
  1: 'Foundations & Setup',
  2: 'Manual Craft & Execution',
  3: 'Real-World Proof & Selling',
  4: 'First Income & Repeatable System',
};

function normalizePhase(raw: string | undefined, idx: number, total: number): 1 | 2 | 3 | 4 {
  const digit = Number((raw ?? '').match(/[1-4]/)?.[0]);
  if (digit === 1 || digit === 2 || digit === 3 || digit === 4) return digit;
  const ratio = idx / Math.max(1, total);
  if (ratio < 0.25) return 1;
  if (ratio < 0.56) return 2;
  if (ratio < 0.8) return 3;
  return 4;
}

export async function POST(req: Request) {
  const userId = await getOptionalUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Missing journeyId or pathId' }, { status: 400 });
    }

    const store = getStore();
    const journey = await store.getJourney(parsed.data.journeyId);
    if (!journey) return NextResponse.json({ error: 'Journey not found' }, { status: 404 });
    if (journey.userId !== userId) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const selectedPath = journey.paths.find((p) => p.id === parsed.data.pathId);
    if (!selectedPath) {
      return NextResponse.json({ error: 'Selected path not found in journey' }, { status: 404 });
    }

    // HARD SERVER LOCK: once one path is chosen for a goal, other path names are strictly read-only history.
    if (journey.activePathId && journey.activePathId !== selectedPath.id) {
      return NextResponse.json(
        {
          error:
            'This goal is already locked to your selected path. The other path names are saved as read-only history. Create a New Goal to pursue a different path.',
        },
        { status: 409 }
      );
    }

    // Lock activePathId permanently on first commit
    if (!journey.activePathId) {
      await store.updateJourney(journey.id, { activePathId: selectedPath.id });
    }

    const cached = await store.getRoadmapByPath(journey.id, selectedPath.id);
    if (cached) {
      const notes = await store.listNotesByRoadmap(cached.id);
      return NextResponse.json({ roadmap: cached, notes, cached: true });
    }

    const mdOutput = await callSarvamMarkdown({
      system: `You are a blunt, hands-on 2026 Indian mentor building an END-TO-END PRACTICAL, MANUAL-FIRST curriculum.
The learner wants real mastery they can execute BY HAND (not passive theory, not relying blindly on AI copy-paste).
Design EXACTLY 8 to 10 ordered lessons across 4 progressive phases:
- Phase 1 (2 lessons): Foundations & Setup — realistic positioning, choosing one sharp niche/buyer, manual workspace & offer setup.
- Phase 2 (2 to 3 lessons): Manual Craft & Execution — exact hands-on steps, workflows, audits, frameworks, templates, and quality control done manually.
- Phase 3 (2 to 3 lessons): Real-World Proof & Selling — building proof without permission, outreach, discovery calls, pricing defense, objection handling.
- Phase 4 (2 lessons): First Income & Repeatable System — closing first paying work, smooth delivery standards, retention, weekly operating cadence.

MODULE TYPE GATING (be smart, zero busywork):
- Orientation / foundation / setup lessons -> module_type: concept
- High-leverage hands-on drills & real-world checkpoints (3 or 4 total across the roadmap) -> module_type: milestone

RESPOND STRICTLY IN MARKDOWN USING \`# keyword\`, \`---\`, AND \`===\` BETWEEN LESSONS:

# summary
Two to three crisp sentences describing how completing these 4 phases takes someone from zero to doing this work manually and earning real income.
---
# soft_skill_ratio
60
===
# phase
1
---
# title
Short Concrete Lesson Title
---
# focus_tag
soft_skill | execution
---
# module_type
concept | milestone
---
# estimated_minutes
35
---
# why_it_matters
One sharp sentence on what breaks in the real world if you skip this lesson.
---
# outcome
One concrete manual capability you walk away with.
---
# manual_deliverable
Exact tangible artifact, checklist, call script, audit, or exercise you complete by hand.
---
# tools_needed
Google Docs | Spreadsheets | Phone Notes (keep tools free & practical)`,
      user: `GOAL: ${journey.goalText}
LOCKED CHOSEN PATH: ${selectedPath.title} (${selectedPath.category})
SUMMARY: ${selectedPath.summary}
DAY IN LIFE: ${selectedPath.dayInLife}
HUMAN EDGE: ${selectedPath.aiResilience ?? 'Human discovery, taste, accountability, and negotiation'}
TOP SOFT SKILLS: ${selectedPath.topSoftSkills.join(', ')}
BIGGEST TRAP: ${selectedPath.biggestTrap}
TARGET INCOME: ${selectedPath.incomeRangeInr.earlyMonths} -> ${selectedPath.incomeRangeInr.established}`,
      maxTokens: 6400,
      temperature: 0.3,
    });

    const parts = mdOutput
      .split(/^\s*={3,}\s*$/m)
      .map((p) => p.trim())
      .filter(Boolean);
    const metaKV = parseMarkdownKV(parts[0] ?? '');
    const moduleRecords = parseMarkdownRecords(parts.slice(1).join('\n===\n'), 'title');

    const totalRaw = Math.min(moduleRecords.length, 10);
    const modules: RoadmapModule[] = moduleRecords.slice(0, 10).map((rec, idx) => {
      const title = (rec.title ?? `Lesson ${idx + 1}`).trim();
      const mins = Math.round(Number((rec.estimated_minutes ?? '30').match(/\d+/)?.[0] ?? 30));
      const phase = normalizePhase(rec.phase, idx, totalRaw);
      const tools = parseListField(rec.tools_needed, 4);
      return {
        skillSlug: `${phase}-${idx + 1}-${slugify(title) || `lesson-${idx + 1}`}`.slice(0, 64),
        order: idx + 1,
        phase,
        phaseTitle: PHASE_TITLES[phase],
        title,
        focusTag: (rec.focus_tag ?? '').toLowerCase().includes('exec') ? 'execution' : 'soft_skill',
        moduleType: (rec.module_type ?? '').toLowerCase().includes('mile') ? 'milestone' : 'concept',
        estimatedMinutes: Math.max(15, Math.min(180, mins)),
        whyItMatters: rec.why_it_matters || 'Essential step for delivering reliable real-world outcomes.',
        outcome: rec.outcome || 'Clear hands-on execution skill.',
        manualDeliverable:
          rec.manual_deliverable || 'Draft and review one real-world example manually before moving on.',
        toolsNeeded: tools.length > 0 ? tools : ['Notebook / Google Docs'],
      };
    });

    // Guarantee chronological phase ordering
    modules.sort((a, b) => (a.phase ?? 1) - (b.phase ?? 1) || a.order - b.order);
    modules.forEach((m, i) => {
      m.order = i + 1;
    });

    if (modules.length < 4) {
      return NextResponse.json(
        { error: 'Could not generate a complete roadmap. Please retry.' },
        { status: 502 }
      );
    }

    // Ensure at least 2 realistic milestones exist across the roadmap
    const milestoneCount = modules.filter((m) => m.moduleType === 'milestone').length;
    if (milestoneCount < 2) {
      modules[Math.floor(modules.length * 0.45)].moduleType = 'milestone';
      modules[modules.length - 1].moduleType = 'milestone';
    }

    const ratioRaw = Number((metaKV.soft_skill_ratio ?? '60').match(/\d+/)?.[0] ?? 60);
    const roadmap = await store.createRoadmap({
      journeyId: journey.id,
      userId,
      pathId: selectedPath.id,
      pathTitle: selectedPath.title,
      summary:
        metaKV.summary ||
        `A practical end-to-end roadmap to master ${selectedPath.title} manually and turn it into repeatable income.`,
      softSkillRatio: Math.max(35, Math.min(85, Math.round(ratioRaw))),
      modules,
    });

    return NextResponse.json({ roadmap, notes: [], cached: false });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Roadmap generation failed' },
      { status: 500 }
    );
  }
}
