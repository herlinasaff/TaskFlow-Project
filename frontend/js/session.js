// Manajemen Sesi Pengguna
import { SESSION_STORAGE_KEY } from './config.js';

export function getSessionUser() {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

export function saveSessionUser(user) {
  try {
    if (user) localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
    else localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch (e) {
    console.error(e);
  }
}

export function updateSessionUser(patch) {
  const current = getSessionUser();
  if (!current) return null;
  const updated = { ...current, ...patch };
  saveSessionUser(updated);
  return updated;
}

export function clearSessionUser() {
  saveSessionUser(null);
}
