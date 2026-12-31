jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} },
}));

import { makeSearchCache } from '@/features/search/cache';

function memoryStore() {
  const m = new Map<string, string>();
  return {
    getItem: async (k: string) => m.get(k) ?? null,
    setItem: async (k: string, v: string) => { m.set(k, v); },
    removeItem: async (k: string) => { m.delete(k); },
    raw: m,
  };
}

const entry = { categoryId: 'c1', radiusKm: 5, minRating: 0, lat: 7.07, lng: 125.61, results: [] };

describe('search cache', () => {
  it('gives back what was saved', async () => {
    const cache = makeSearchCache(memoryStore(), () => 1000);
    await cache.save(entry);
    expect(await cache.load()).toMatchObject({ categoryId: 'c1', radiusKm: 5, savedAt: 1000 });
  });
  it('returns null when nothing was saved', async () => {
    expect(await makeSearchCache(memoryStore()).load()).toBeNull();
  });
  it('drops a search older than a day', async () => {
    const store = memoryStore();
    await makeSearchCache(store, () => 0).save(entry);
    expect(await makeSearchCache(store, () => 25 * 60 * 60 * 1000).load()).toBeNull();
  });
  it('ignores damaged data', async () => {
    const store = memoryStore();
    store.raw.set('handhop.lastSearch.v1', '{not json');
    expect(await makeSearchCache(store).load()).toBeNull();
    store.raw.set('handhop.lastSearch.v1', JSON.stringify({ hello: 'world' }));
    expect(await makeSearchCache(store).load()).toBeNull();
  });
  it('clears', async () => {
    const cache = makeSearchCache(memoryStore());
    await cache.save(entry);
    await cache.clear();
    expect(await cache.load()).toBeNull();
  });
});
