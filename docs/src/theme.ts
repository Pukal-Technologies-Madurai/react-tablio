import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { reducedMotion } from './hooks';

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

/** Switches the theme. With `from` and the glass effect, the new one spreads out from the middle of that element. */
export function toggleTheme(from?: Element) {
  const next = mode === 'dark' ? 'light' : 'dark', box = from?.getBoundingClientRect(), root = document.documentElement;
  if (!box || !root.dataset.look || reducedMotion() || !document.startViewTransition) apply(next);
  else {
    const x = box.left + box.width / 2, y = box.top + box.height / 2;
    root.style.setProperty('--from', `${x}px ${y}px`);
    root.style.setProperty('--reach', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
    document.startViewTransition(() => flushSync(() => apply(next)));
  }
  try { localStorage.setItem(key, next); } catch { /* Private windows may refuse storage. */ }
}
export const onTheme = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const useTheme = () => useSyncExternalStore(onTheme, () => mode, () => mode);
