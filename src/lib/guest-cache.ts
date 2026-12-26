'use client';

import type { CareerPath, PathSource } from './db/types';
import type { LangStyleKey } from './languages';

const GUEST_PREVIEW_KEY = 'selfbuilt_guest_preview_v1';

export interface GuestPreviewData {
  goalText: string;
  preferredLang: LangStyleKey;
  paths: CareerPath[];
  sources: PathSource[];
  pendingPathId?: string | null;
  savedAt: string;
}

/**
 * Guest preview data is intentionally stored ONLY in the user's browser cache.
 * Zero guest data is ever written to the server database.
 */
export function saveGuestPreview(data: GuestPreviewData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GUEST_PREVIEW_KEY, JSON.stringify(data));
  } catch {
    // ignore quota issues
  }
}

export function loadGuestPreview(): GuestPreviewData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(GUEST_PREVIEW_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GuestPreviewData;
    if (!parsed?.goalText || !Array.isArray(parsed?.paths)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function setGuestPendingPath(pathId: string): void {
  const existing = loadGuestPreview();
  if (!existing) return;
  saveGuestPreview({ ...existing, pendingPathId: pathId });
}

export function clearGuestPreview(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(GUEST_PREVIEW_KEY);
  } catch {
    // ignore
  }
}
