import type {CSSProperties} from 'react';
export interface ThemeTokens {
  background?: string;
  foreground?: string;
  headerBackground?: string;
  headerForeground?: string;
  border?: string;
  accent?: string;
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
