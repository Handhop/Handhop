// Keeps the sign-in in the phone's secure store (Keychain on iPhone, Keystore on Android), not in plain storage.
// The secure store holds small values only (about 2 KB), so a long value is cut into pieces.
// Phones that signed in before this change are moved over quietly the first time, so nobody is logged out.

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

const CHUNK = 1500;
const countKey = (k: string) => `${k}.n`;
const partKey = (k: string, i: number) => `${k}.${i}`;

async function readSecure(key: string): Promise<string | null> {
  const n = Number(await SecureStore.getItemAsync(countKey(key)));
  if (!Number.isInteger(n) || n < 1) return null;
  let out = '';
  for (let i = 0; i < n; i++) {
    const part = await SecureStore.getItemAsync(partKey(key, i));
    if (part === null) return null; // a piece is missing: treat as signed out, never half a session
    out += part;
  }
  return out;
}

async function removeSecure(key: string): Promise<void> {
  const n = Number(await SecureStore.getItemAsync(countKey(key)));
  if (Number.isInteger(n)) for (let i = 0; i < n; i++) await SecureStore.deleteItemAsync(partKey(key, i));
  await SecureStore.deleteItemAsync(countKey(key));
}

export const secureStorage = {
  async getItem(key: string): Promise<string | null> {
    const secure = await readSecure(key);
    if (secure !== null) return secure;
    // Older sign-in stored in plain storage: move it over, then remove the plain copy.
    const old = await AsyncStorage.getItem(key);
    if (old !== null) {
      await secureStorage.setItem(key, old);
      await AsyncStorage.removeItem(key);
    }
    return old;
  },
  async setItem(key: string, value: string): Promise<void> {
    await removeSecure(key);
    const parts = value.match(new RegExp(`[\\s\\S]{1,${CHUNK}}`, 'g')) ?? [''];
    for (let i = 0; i < parts.length; i++) await SecureStore.setItemAsync(partKey(key, i), parts[i]);
    await SecureStore.setItemAsync(countKey(key), String(parts.length));
  },
  async removeItem(key: string): Promise<void> {
    await removeSecure(key);
    await AsyncStorage.removeItem(key);
  },
};
