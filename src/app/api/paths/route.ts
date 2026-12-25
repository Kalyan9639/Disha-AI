import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getOptionalUserId } from '@/lib/auth';
import { getStore, type CareerPath, type PathSource } from '@/lib/db';
import { getLanguageConfig } from '@/lib/languages';
import {
  parseIntList,
  parseListField,
  parseMarkdownRecords,
} from '@/lib/md-parser';
import { callSarvamMarkdown } from '@/lib/sarvam';
import { isOutdatedCommodityPath, LangStyleSchema } from '@/lib/schemas';
import { searchTavily } from '@/lib/tavily';
import { slugify } from '@/lib/utils';

export const maxDuration = 120;

const RequestSchema = z.object({
  goalText: z.string().trim().min(10, 'Describe your goal in at least 10 characters.').max(1200),
  preferredLang: LangStyleSchema.default('en-IN'),
});

const guestIpHits = new Map<string, number[]>();

function checkGuestRateLimit(ip: string): boolean {
  const limit = Number(process.env.MAX_GUEST_PATH_SEARCHES_PER_IP_PER_HOUR || 4);
  const now = Date.now();
  const windowMs = 60 * 60 * 1000;
  const recent = (guestIpHits.get(ip) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    guestIpHits.set(ip, recent);
    return false;
  }
  recent.push(now);
  guestIpHits.set(ip, recent);
  return true;
}

function normalizeCategory(raw: string | undefined): CareerPath['category'] {
  const v = (raw ?? '').toLowerCase();
  if (v.includes('service') || v.includes('agency') || v.includes('business')) return 'service_business';
  if (v.includes('creator') || v.includes('media') || v.includes('video')) return 'creator_media';
  if (v.includes('remote') || v.includes('role') || v.includes('job')) return 'remote_role';
  if (v.includes('hybrid') || v.includes('consult')) return 'hybrid';
  return 'freelance';
}

function normalizeWorkStyle(raw: string | undefined): CareerPath['workStyle'] {
  const v = (raw ?? '').toLowerCase();
  if (v.includes('job') || v.includes('flex')) return 'flexible_job';
  if (v.includes('hybrid')) return 'hybrid';
  return 'self_reliant';
}

export async function POST(req: Request) {
  try {
    const rawBody = await req.json();
    const parsed = RequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid goal input' },
        { status: 400 }
      );
    }

    const { goalText, preferredLang } = parsed.data;
    const userId = await getOptionalUserId();
    const isGuest = !userId;

    if (isGuest) {
      const ip =
        req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
        req.headers.get('x-real-ip') ??
        'local-guest';
      if (!checkGuestRateLimit(ip)) {
        return NextResponse.json(
          { error: 'Free exploration limit reached for this hour. Sign in to continue.' },
          { status: 429 }
        );
      }
    } else {
      const maxPerDay = Number(process.env.MAX_PATH_SEARCHES_PER_USER_PER_DAY || 6);
      const count = await getStore().countRecentUsage(userId, 'paths', 24 * 60 * 60 * 1000);
      if (count >= maxPerDay) {
        return NextResponse.json(
          { error: `Daily path-discovery limit (${maxPerDay}/day) reached.` },
          { status: 429 }
        );
      }
    }

    // Step 1: Dual-Angle Search Query Planner using resilient Markdown `# key` / `---` format
    const queryMd = await callSarvamMarkdown({
      system: `Generate 2 sharp web search queries for the current 2025-2026 Indian work & B2B market.
Respond ONLY in this exact Markdown format (no extra commentary):

# opportunity_query
realistic high-demand independent, consulting, service, or flexible remote paths in India with INR income
---
# ai_shift_query
which skills and services in this domain are growing in the AI era 2025 2026 India vs replaced by automation`,
      user: `User goal: "${goalText}"`,
      maxTokens: 1500,
      temperature: 0.2,
    });

    const qLines = parseMarkdownRecords(`===\n${queryMd}`, 'opportunity_query')[0] ?? {};
    const queries = [qLines.opportunity_query, qLines.ai_shift_query].filter(
      (q): q is string => Boolean(q && q.length > 6)
    );
    if (queries.length === 0) {
      queries.push(
        `high demand AI resilient B2B services remote roles India monthly income INR 2026`,
        `freelance skills growing vs replaced by AI India 2026`
      );
    }

    // Step 2: Live Tavily search (last 12 months, spam domains excluded)
    const searchBatches = await Promise.all(
      queries.slice(0, 2).map((q) =>
        searchTavily(q, { maxResults: 5, skipDiskCache: isGuest, recentOnly: true }).catch(
          () => [] as PathSource[]
        )
      )
    );

    const uniqueSourcesMap = new Map<string, PathSource>();
    for (const batch of searchBatches) {
      for (const item of batch) {
        if (!uniqueSourcesMap.has(item.url)) {
          uniqueSourcesMap.set(item.url, item);
        }
      }
    }
    const allSources = Array.from(uniqueSourcesMap.values()).slice(0, 10);

    // Step 3: Generate 7-10 modern paths in structured Markdown (never brittle JSON!)
    const langCfg = getLanguageConfig(preferredLang);
    const sourcesContext =
      allSources.length > 0
        ? allSources
            .map((s, idx) => `[${idx + 1}] ${s.title}\nURL: ${s.url}\nExcerpt: ${s.snippet}`)
            .join('\n\n')
        : 'No live excerpts available; stay conservative with Indian market ranges.';

    const mdOutput = await callSarvamMarkdown({
      system: `You are a sharp, modern 2026 Indian career & independent-income strategist.
Write 7 to 10 DISTINCT, concrete earning paths tailored to the user's goal.

STRICT 2026 AI-ERA FILTER (DO NOT RECOMMEND OUTDATED ROLES):
Generative AI has commoditized low-barrier execution. NEVER recommend standalone pre-AI commodity jobs like:
- Basic copywriting, SEO blog writing, article writing, or generic social media captioning
- Manual data entry, typing, transcription, or basic translation
- Template logo design, basic Canva flyers, or simple background removal
- Boilerplate WordPress/HTML page setup or Tier-1 script-reading chat support
- NGO fellowships, academic grants, crypto, dropshipping, or vague labels like "General Freelance Work"

INSTEAD recommend diverse, AI-RESILIENT paths tailored strictly to the user's exact goal, where human trust, discovery, negotiation, accountability, taste, field judgment, or workflow orchestration earns strong pay. Avoid repeating generic cliché titles; invent concrete roles grounded in the actual 2025-2026 Indian market excerpts below.

HONESTY & FORMAT RULES:
- Do NOT invent numeric "/10" scores. Use honest short labels for flexibility and demand.
- Do NOT write URLs. Output ONLY integer excerpt numbers under # source_ids (e.g. 1, 3), or leave blank if none directly match.
- Write clear, natural English (context: ${langCfg.label}). No em-dashes.

RESPOND STRICTLY USING \`===\` BETWEEN PATHS, \`# keyword\` FOR EACH FIELD, AND \`---\` BETWEEN FIELDS:

===
# title
Specific Modern Path Title
---
# category
freelance | service_business | creator_media | remote_role | hybrid
---
# tagline
One crisp 6-10 word hook
---
# summary
Two clear sentences on what problem you solve and who pays.
---
# early_income
₹20k to ₹40k/mo
---
# established_income
₹90k to ₹2L/mo
---
# ramp_up
3 to 5 mo
---
# start_cost
₹0 to ₹3,000
---
# work_style
self_reliant | flexible_job | hybrid
---
# flexibility_tag
Async schedule / Location flexible / Fixed calls (pick short honest phrase)
---
# demand_tag
Retainer-based / Commission + base / Project sprints (pick short honest phrase)
---
# day_in_life
Honest 1-2 sentence reality of a typical Tuesday.
---
# soft_skills
Stakeholder discovery | Pricing defense | Scope control
---
# biggest_trap
One blunt mistake beginners make here.
---
# human_edge
One sentence explaining why human trust and judgment keep this valuable in the AI era.
---
# source_ids
1, 3`,
      user: `USER GOAL:\n"${goalText}"\n\nRECENT 2025-2026 MARKET EXCERPTS (INDIA):\n${sourcesContext}`,
      maxTokens: 7800,
      temperature: 0.35,
    });

    const parsedRecords = parseMarkdownRecords(mdOutput, 'title');
    if (parsedRecords.length === 0) {
      return NextResponse.json(
        { error: 'Could not read career paths from the response. Please retry once.' },
        { status: 502 }
      );
    }

    const mappedPaths: CareerPath[] = [];
    const seenIds = new Set<string>();

    for (let i = 0; i < parsedRecords.length; i++) {
      const rec = parsedRecords[i];
      const title = (rec.title ?? '').trim();
      if (!title || title.length < 3) continue;
      if (isOutdatedCommodityPath(title)) continue;

      let id = slugify(title) || `path-${i + 1}`;
      if (seenIds.has(id)) id = `${id}-${i + 1}`;
      seenIds.add(id);

      const rawIds = parseIntList(rec.source_ids);
      const sources: PathSource[] = [];
      const usedUrls = new Set<string>();
      for (const n of rawIds) {
        const hit = allSources[n - 1];
        if (hit && !usedUrls.has(hit.url)) {
          usedUrls.add(hit.url);
          sources.push(hit);
        }
      }

      const skills = parseListField(rec.soft_skills, 4);
      mappedPaths.push({
        id,
        title,
        category: normalizeCategory(rec.category),
        tagline: rec.tagline || 'Modern skill-backed path with strong human leverage',
        summary: rec.summary || 'Solve high-trust business problems using practical judgment and modern tools.',
        incomeRangeInr: {
          earlyMonths: rec.early_income || '₹15k to ₹35k/mo',
          established: rec.established_income || '₹75k to ₹1.8L/mo',
        },
        rampUpMonths: rec.ramp_up || '3 to 6 mo',
        startupCapitalInr: rec.start_cost || '₹0 to ₹5,000',
        freedomScore: 5,
        incomeSpeedScore: 5,
        stabilityScore: 5,
        rejectionToughness: 5,
        flexibilityTag: rec.flexibility_tag || 'Flexible schedule',
        demandTag: rec.demand_tag || 'Client retainers',
        workStyle: normalizeWorkStyle(rec.work_style),
        dayInLife: rec.day_in_life || 'Client discovery calls, focused execution, and clear weekly progress check-ins.',
        topSoftSkills: skills.length >= 2 ? skills : ['Client discovery', 'Pricing clarity', 'Scope control'],
        biggestTrap: rec.biggest_trap || 'Competing on cheap execution instead of clear business outcomes.',
        aiResilience: rec.human_edge || undefined,
        sources: sources.slice(0, 3),
      });
    }

    const paths = mappedPaths.slice(0, 10);
    if (paths.length === 0) {
      return NextResponse.json(
        { error: 'No modern paths matched your goal phrasing. Try adding a little more detail.' },
        { status: 502 }
      );
    }

    if (isGuest) {
      return NextResponse.json({
        mode: 'guest',
        journeyId: null,
        goalText,
        preferredLang,
        paths,
        sources: allSources,
      });
    }

    const journey = await getStore().createJourney({
      userId,
      goalText,
      preferredLang,
      paths,
      activePathId: null,
    });
    await getStore().logUsage({
      userId,
      action: 'paths',
      estimatedCostInr: 0.14,
    });

    return NextResponse.json({
      mode: 'saved',
      journeyId: journey.id,
      goalText: journey.goalText,
      preferredLang: journey.preferredLang,
      paths: journey.paths,
      sources: allSources,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to generate paths';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
