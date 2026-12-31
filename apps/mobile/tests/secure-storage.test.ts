const mockStore = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (k: string) => mockStore.get(k) ?? null,
  setItemAsync: async (k: string, v: string) => { mockStore.set(k, v); },
  deleteItemAsync: async (k: string) => { mockStore.delete(k); },
}));
const mockPlain = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: async (k: string) => mockPlain.get(k) ?? null,
    setItem: async (k: string, v: string) => { mockPlain.set(k, v); },
    removeItem: async (k: string) => { mockPlain.delete(k); },
  },
}));

import { secureStorage } from '@/lib/secure-storage';

beforeEach(() => { mockStore.clear(); mockPlain.clear(); });

describe('secureStorage', () => {
  it('stores a long value in pieces and reads it back whole', async () => {
    const big = 'x'.repeat(5000) + 'END';
    await secureStorage.setItem('s', big);
    expect([...mockStore.values()].every((v) => v.length <= 1500)).toBe(true);
    expect(await secureStorage.getItem('s')).toBe(big);
  });
  it('overwrites without leaving old pieces', async () => {
    await secureStorage.setItem('s', 'a'.repeat(4000));
    await secureStorage.setItem('s', 'short');
    expect(await secureStorage.getItem('s')).toBe('short');
    expect(mockStore.size).toBe(2);
  });
  it('moves an old mockPlain-storage sign-in over and removes the mockPlain copy', async () => {
    mockPlain.set('s', 'old-session');
    expect(await secureStorage.getItem('s')).toBe('old-session');
    expect(mockPlain.has('s')).toBe(false);
    expect(await secureStorage.getItem('s')).toBe('old-session');
  });
  it('treats a missing piece as signed out, never half a session', async () => {
    await secureStorage.setItem('s', 'y'.repeat(4000));
    mockStore.delete('s.1');
    expect(await secureStorage.getItem('s')).toBeNull();
  });
  it('removes everything', async () => {
    await secureStorage.setItem('s', 'z'.repeat(4000));
    await secureStorage.removeItem('s');
    expect(mockStore.size).toBe(0);
  });
});
