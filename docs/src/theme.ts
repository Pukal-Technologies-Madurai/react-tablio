import { useSyncExternalStore } from 'react';

type Mode = 'light' | 'dark';
const key = 'tablio-theme';
const listeners = new Set<() => void>();
const system = () => globalThis.matchMedia?.('(prefers-color-scheme: dark)');
const stored = (): Mode | null => {
  try { const value = localStorage.getItem(key); return value === 'dark' || value === 'light' ? value : null; } catch { return null; }
};
let mode: Mode = stored() ?? (system()?.matches ? 'dark' : 'light');

function apply(next: Mode) {
  mode = next;
  // There is no document while pages are prerendered.
  if (typeof document !== 'undefined') document.documentElement.dataset.theme = next;
  listeners.forEach(listener => listener());
}
apply(mode);
// Follow the system until the reader has chosen.
system()?.addEventListener?.('change', event => { if (!stored()) apply(event.matches ? 'dark' : 'light'); });

export function toggleTheme() {
  apply(mode === 'dark' ? 'light' : 'dark');
  try { localStorage.setItem(key, mode); } catch { /* Private windows may refuse storage. */ }
}
export const useTheme = () => useSyncExternalStore(listener => { listeners.add(listener); return () => listeners.delete(listener); }, () => mode, () => mode);
