// Admin mode: everything Pro has, for testing exports without a licence.
// It exists only when the app runs locally (npm run dev, or a localhost preview). On the public site the toggle
// is not shown and admin is always off, so nobody gets Pro by flipping it.
import { useSyncExternalStore } from 'react';

const KEY = 'say-reels.admin';
export const adminAvailable = import.meta.env.DEV || ['localhost', '127.0.0.1'].includes(location.hostname);

const listeners = new Set<() => void>();
let on = adminAvailable && localStorage.getItem(KEY) === '1';

export function setAdmin(value: boolean) {
  if (!adminAvailable) return;
  on = value;
  localStorage.setItem(KEY, value ? '1' : '0');
  listeners.forEach((l) => l());
}

export function useAdmin(): boolean {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => on,
  );
}
