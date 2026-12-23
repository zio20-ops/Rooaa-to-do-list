import { STORAGE_KEYS } from '../data/schedule';

export async function hashPassword(password) {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(`roaa-atelier::${password}`);
    const digest = await window.crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
  }
  let hash = 2166136261;
  const salted = `roaa-atelier::${password}`;
  for (let i = 0; i < salted.length; i += 1) {
    hash ^= salted.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv-${(hash >>> 0).toString(16)}`;
}

export function getStoredPasswordHash() {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.passwordHash) || '';
  } catch {
    return '';
  }
}

export function savePasswordHash(hash) {
  window.localStorage.setItem(STORAGE_KEYS.passwordHash, hash);
}
