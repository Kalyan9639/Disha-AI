import { LocalJsonStore } from './local-store';
import { SupabaseStore } from './supabase-store';

export type AppStore = LocalJsonStore | SupabaseStore;

let singleton: AppStore | null = null;
let cachedMode: 'supabase' | 'local' | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

/**
 * Automatically selects Supabase Postgres + Storage when SUPABASE_URL and
 * SUPABASE_SERVICE_ROLE_KEY are configured; otherwise falls back to LocalJsonStore.
 * Guest previews on `/` are never written to either store.
 */
export function getStore(): AppStore {
  const mode: 'supabase' | 'local' = isSupabaseConfigured() ? 'supabase' : 'local';
  if (singleton && cachedMode === mode) {
    return singleton;
  }
  cachedMode = mode;
  singleton =
    mode === 'supabase'
      ? new SupabaseStore(
          process.env.SUPABASE_URL!.trim(),
          process.env.SUPABASE_SERVICE_ROLE_KEY!.trim()
        )
      : new LocalJsonStore();
  return singleton;
}

export * from './types';
