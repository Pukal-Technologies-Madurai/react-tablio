import type {CSSProperties} from 'react';
import type {Column} from './core.js';
import type {FilterExpression} from './models.js';
import type {GetCellFormat} from './index.js';
export interface FormatRule<T> {
  type?: undefined;
  /** Columns to format. Omit to format the whole row. */
  columnId?: string | readonly string[];
  /** A filter expression tested against the row, or a function of the cell value and row. */
  when: FilterExpression | ((value: any, row: T) => boolean);
  /** Use `backgroundColor`, not the `background` shorthand. */
  style?: CSSProperties;
  className?: string;
  title?: string;
}
export interface ColorScaleRule {
  type: 'scale';
  columnId: string | readonly string[];
  /** Two or more hex colors, from lowest to highest. The text color is chosen for contrast. */
  colors: readonly string[];
  /** Defaults to the lowest and highest values in `rows`. */
  min?: number;
  max?: number;
}
export type ConditionalFormatRule<T> = FormatRule<T> | ColorScaleRule;
/** `rows` is only needed by color scales without `min` and `max`. Memoize the result. */
export function createConditionalFormat<T>(rules: readonly ConditionalFormatRule<T>[], columns: readonly Column<T>[], rows?: readonly T[]): GetCellFormat<T>;
export function combineFormats<T>(...formats: (GetCellFormat<T> | null | undefined)[]): GetCellFormat<T>;
