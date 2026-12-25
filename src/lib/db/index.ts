import { LocalJsonStore } from './local-store';

let singleton: LocalJsonStore | null = null;

/**
 * Returns the local file-based database store (`.local-data/db.json` + `.local-data/podcasts/*.wav`).
 * Guest previews are intentionally NEVER written here — they live only in the browser cache.
 */
export function getStore(): LocalJsonStore {
  if (!singleton) {
    singleton = new LocalJsonStore();
  }
  return singleton;
}

export * from './types';
