import { useSyncExternalStore } from 'react';

/** The glass effect: a strength from 1 to 100, and the picture behind the glass. At 1 the page has its classic look and
 *  draws no scene at all. Like the theme, both are remembered, and index.html sets the look before the first paint. */
export const backgrounds = {
  'ledger-folds': 'Ledger folds', 'contour-map': 'Contour map', 'porcelain-folds': 'Porcelain folds', 'liquid-ribbon': 'Liquid ribbon', 'first-light': 'First light',
  'reeded-columns': 'Reeded columns', 'raised-cells': 'Raised cells', 'dot-matrix': 'Dot matrix', 'poster-shapes': 'Poster shapes', 'green-hills': 'Green hills',
} as const;
export type Background = keyof typeof backgrounds;
export const weakest = 1, strongest = 100;

const keys = { glass: 'tablio-glass', background: 'tablio-background' };
const listeners = new Set<() => void>();
const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* Private windows may refuse storage. */ } };
const inRange = (value: number) => Math.min(strongest, Math.max(weakest, Math.round(value) || weakest));
const isBackground = (value: string | null): value is Background => value !== null && Object.hasOwn(backgrounds, value);

let glass = inRange(Number(read(keys.glass)));
const saved = read(keys.background);
let background: Background = isBackground(saved) ? saved : 'ledger-folds';

function apply() {
  // There is no document while pages are prerendered.
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    if (glass > weakest) root.dataset.look = 'glass'; else delete root.dataset.look;
    // The classic backdrop fades out over the first tenth of the slider.
    root.style.setProperty('--glass-fade', String(Math.min(1, glassStrength() / .1)));
    // A new strength is a new chance for a computer that was too slow before; see Backdrop.tsx.
    delete root.dataset.glass;
  }
  listeners.forEach(listener => listener());
}

/** From 0, the classic look, to 1. */
export const glassStrength = () => (glass - weakest) / (strongest - weakest);
export const chosenBackground = () => background;
export function setGlass(value: number) { glass = inRange(value); write(keys.glass, String(glass)); apply(); }
export function setBackground(value: Background) { background = value; write(keys.background, value); apply(); }
export const onAppearance = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const useGlassLevel = () => useSyncExternalStore(onAppearance, () => glass, () => weakest);
export const useGlassOn = () => useSyncExternalStore(onAppearance, () => glass > weakest, () => false);
export const useBackground = () => useSyncExternalStore(onAppearance, () => background, () => background);
apply();
