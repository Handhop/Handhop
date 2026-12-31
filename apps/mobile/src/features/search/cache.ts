// The last search is kept on the phone and shown first, so a weak signal still shows something.
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { SpecialistResult } from '@/features/search/search-rules';

const KEY = 'handhop.lastSearch.v1';
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

export type CachedSearch = {
  categoryId: string;
  radiusKm: number;
  minRating: number;
  lat: number;
  lng: number;
  savedAt: number;
  results: SpecialistResult[];
};

export type KeyValueStore = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

export function makeSearchCache(store: KeyValueStore = AsyncStorage, now: () => number = Date.now) {
  return {
    async save(entry: Omit<CachedSearch, 'savedAt'>): Promise<void> {
      await store.setItem(KEY, JSON.stringify({ ...entry, savedAt: now() }));
    },
    /** The cached search, or null when there is none, it is a day old, or it is damaged. */
    async load(): Promise<CachedSearch | null> {
      try {
        const raw = await store.getItem(KEY);
        if (!raw) return null;
        const v = JSON.parse(raw) as CachedSearch;
        if (!Array.isArray(v.results) || typeof v.savedAt !== 'number') return null;
        if (now() - v.savedAt > MAX_AGE_MS) return null;
        return v;
      } catch {
        return null;
      }
    },
    async clear(): Promise<void> {
      await store.removeItem(KEY);
    },
  };
}

export const searchCache = makeSearchCache();
