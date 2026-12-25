import { getStore, type PathSource } from './db';

const SEARCH_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h cache protects 500-credit Tavily cap

/**
 * Low-signal, off-topic, or SEO-farm domains excluded from career market grounding.
 */
const EXCLUDED_DOMAINS = [
  'fundsforngos.org',
  'pinterest.com',
  'in.pinterest.com',
  'brainly.in',
  'quora.com',
  'justdial.com',
  'scribd.com',
  'slideshare.net',
];

interface TavilyResultItem {
  title?: string;
  url?: string;
  content?: string;
}

interface TavilyResponse {
  results?: TavilyResultItem[];
}

export interface SearchOptions {
  maxResults?: number;
  /** Skip persistent disk cache (used for guest calls so zero guest data touches disk DB) */
  skipDiskCache?: boolean;
  /** Restrict to articles from the last 12 months so pre-AI era job lists don't pollute context */
  recentOnly?: boolean;
}

const memoryCache = new Map<string, { expiresAt: number; results: PathSource[] }>();

function normalizeQuery(query: string): string {
  return query.trim().toLowerCase().replace(/\s+/g, ' ');
}

async function executeTavilyRequest(
  apiKey: string,
  query: string,
  maxResults: number,
  useYearFilter: boolean
): Promise<PathSource[]> {
  const payload: Record<string, unknown> = {
    api_key: apiKey,
    query,
    search_depth: 'basic', // 1 credit per search
    topic: 'general',
    max_results: maxResults,
    exclude_domains: EXCLUDED_DOMAINS,
    include_answer: false,
    include_raw_content: false,
  };

  if (useYearFilter) {
    payload.time_range = 'year';
  }

  const res = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Tavily search failed (${res.status}): ${detail.slice(0, 200)}`);
  }

  const data = (await res.json()) as TavilyResponse;
  return (data.results ?? [])
    .filter((r) => Boolean(r.url && r.title))
    .map((r) => ({
      title: String(r.title).trim().slice(0, 140),
      url: String(r.url).trim(),
      // Keep 560 chars so concrete INR numbers and AI-era demand shifts aren't cut off mid-sentence
      snippet: String(r.content ?? '').replace(/\s+/g, ' ').trim().slice(0, 560),
    }));
}

export async function searchTavily(
  query: string,
  options?: SearchOptions
): Promise<PathSource[]> {
  const maxResults = Math.min(options?.maxResults ?? 6, 8);
  const recentOnly = options?.recentOnly ?? true;
  const key = `${recentOnly ? 'yr:' : 'all:'}${normalizeQuery(query)}`;

  // 1. In-memory cache first
  const memHit = memoryCache.get(key);
  if (memHit && memHit.expiresAt > Date.now()) {
    return memHit.results.slice(0, maxResults);
  }

  // 2. Persistent disk cache for signed-in sessions
  if (!options?.skipDiskCache) {
    const diskHit = await getStore().getSearchCache(key, SEARCH_CACHE_TTL_MS);
    if (diskHit && diskHit.length > 0) {
      memoryCache.set(key, { expiresAt: Date.now() + SEARCH_CACHE_TTL_MS, results: diskHit });
      return diskHit.slice(0, maxResults);
    }
  }

  const apiKey = process.env.TAVILY_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('Search service is currently unavailable.');
  }

  let cleaned = await executeTavilyRequest(apiKey, query, maxResults, recentOnly);

  // Graceful fallback only if 12-month filter was too narrow for a hyper-specific regional query
  if (recentOnly && cleaned.length < 2) {
    cleaned = await executeTavilyRequest(apiKey, query, maxResults, false);
  }

  memoryCache.set(key, { expiresAt: Date.now() + SEARCH_CACHE_TTL_MS, results: cleaned });
  if (!options?.skipDiskCache && cleaned.length > 0) {
    await getStore().setSearchCache(key, cleaned);
  }

  return cleaned;
}
