import type {Column} from './core.js';
export type XlsxValue = string | number | boolean | Date | null;
export interface XlsxColumn<T> extends Column<T> {
  /** Excel number format for this column, such as `#,##0.00` or `dd/mm/yyyy`. */
  excelFormat?: string;
  editor?: 'text' | 'number' | 'date' | 'select' | 'checkbox' | (string & {});
  filterType?: 'text' | 'number' | 'date' | 'select';
}
export interface XlsxOptions {
  /** 1–31 characters. Defaults to `Sheet1`. */
  sheetName?: string;
  /** Keep the header visible while scrolling. Defaults to true. */
  freezeHeader?: boolean;
  /** Add Excel's filter buttons to the header. Defaults to true. */
  autoFilter?: boolean;
}
export function toXlsx<T>(rows: readonly T[], columns: readonly XlsxColumn<T>[], options?: XlsxOptions): Promise<Uint8Array<ArrayBuffer>>;
export function downloadXlsx<T>(fileName: string, rows: readonly T[], columns: readonly XlsxColumn<T>[], options?: XlsxOptions): Promise<void>;
export interface XlsxSheet {sheetNames: string[]; sheetName: string; rows: XlsxValue[][]}
export function readXlsx(data: Blob | ArrayBuffer | Uint8Array, options?: {
  /** Zero-based index or name. Defaults to the first sheet. */
  sheet?: number | string;
  /** Limit on unpacked size, against files that expand enormously. Defaults to 200 MB. */
  maxBytes?: number;
  /** Defaults to 5,000,000. */
  maxCells?: number;
}): Promise<XlsxSheet>;
export interface ImportColumn<T> extends XlsxColumn<T> {
  editorOptions?: readonly (string | number | {value: string | number; label: string})[];
  parse?: (text: string, row: T) => unknown;
  validate?: (value: unknown, row: T) => string | null | undefined;
  valueSetter?: (params: {row: T; value: unknown}) => T;
}
export interface ImportError {
  /** Row number as shown in Excel. */
  row: number;
  columnId: string;
  value: XlsxValue;
  message: string;
}
export interface ImportResult<T> {rows: T[]; errors: ImportError[]; unmatchedHeaders: string[]; missingColumns: string[]}
export function rowsFromSheet<T>(sheetRows: readonly (readonly XlsxValue[])[], columns: readonly ImportColumn<T>[], options?: {
  /** Zero-based index of the header row. */
  headerRow?: number;
  /** Finish each record, usually by adding an ID. */
  createRow?: (record: Partial<T>, index: number) => T;
}): ImportResult<T>;
