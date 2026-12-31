import type {GridLocale} from './index.js';
export type {GridLocale} from './index.js';
/** A ready-made locale with every string translated, including the status bar's labels. */
export interface CompleteGridLocale extends GridLocale {
  direction: 'ltr' | 'rtl';
  statusBar: Record<'rows' | 'selected' | 'count' | 'sum' | 'average', string>;
}
/** Arabic, right to left. */
export const ar: CompleteGridLocale;
/** German. */
export const de: CompleteGridLocale;
/** Spanish. */
export const es: CompleteGridLocale;
/** French. */
export const fr: CompleteGridLocale;
/** Hebrew, right to left. */
export const he: CompleteGridLocale;
/** Hindi. */
export const hi: CompleteGridLocale;
/** Tamil. */
export const ta: CompleteGridLocale;
