import type {Column} from './core.js';
import type {GetCellFormat} from './index.js';
export interface PrintColumn<T> extends Column<T> {format?: (value: any, row?: T) => unknown}
export interface PrintOptions<T> {
  title?: string;
  subtitle?: string;
  pageSize?: 'A3' | 'A4' | 'A5' | 'letter' | 'legal';
  orientation?: 'portrait' | 'landscape';
  /** Prints the same conditional formatting as the grid. Only `style` is used, not `className`. */
  getCellFormat?: GetCellFormat<T>;
  /** Printing lays out every row at once. Defaults to 5,000. */
  maxRows?: number;
  lang?: string;
  dir?: 'ltr' | 'rtl' | 'auto';
}
export function toPrintHtml<T>(rows: readonly T[], columns: readonly PrintColumn<T>[], options?: PrintOptions<T>): string;
/** Opens the print dialog, which includes "Save as PDF". Resolves when the dialog closes. */
export function printRows<T>(rows: readonly T[], columns: readonly PrintColumn<T>[], options?: PrintOptions<T>): Promise<void>;
