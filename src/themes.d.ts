import type {CSSProperties} from 'react';
import type {GridColors} from './colors.js';
export interface ThemeTokens {
  background?: string;
  foreground?: string;
  headerBackground?: string;
  headerForeground?: string;
  border?: string;
  accent?: string;
  /** Grouped rows, group chips and the marker on unsaved cells. */
  secondary?: string;
  /** Group, detail, pinned and filter rows. Defaults to `headerBackground`. */
  surface?: string;
  /** Validation messages. */
  danger?: string;
  selection?: string;
  /** Laid over the row under the pointer. Use a translucent color to keep cell formatting visible. */
  hover?: string;
  fontFamily?: string;
  /** Numbers are pixels. */
  fontSize?: number | string;
  borderRadius?: number | string;
  /** Space on the left and right of each cell. */
  cellPadding?: number | string;
  /** Matches native inputs and scrollbars to the theme. Only used by `createThemeCss`. */
  colorScheme?: 'light' | 'dark';
}
export function themeVariables(tokens: ThemeTokens): CSSProperties;
export function createThemeCss(name: string, tokens: ThemeTokens): string;
export type PaletteName = 'blue' | 'emerald' | 'violet' | 'rose' | 'amber' | 'slate';
export type Palette = Readonly<Required<Pick<GridColors, 'primary' | 'secondary' | 'background' | 'surface' | 'text' | 'border'>>>;
/** Ready-made light and dark sets for the `colors` prop. */
export const palettes: Readonly<Record<PaletteName, {readonly light: Palette; readonly dark: Palette}>>;
