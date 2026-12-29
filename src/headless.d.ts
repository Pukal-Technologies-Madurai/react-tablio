import type {CSSProperties, ChangeEvent, FocusEvent, KeyboardEvent, ReactNode, RefObject} from 'react';
import type {Sort} from './core.js';
import type {Aggregation, FilterExpression} from './models.js';
import type {CellEdit, GridColumn, GridColumnState} from './index.js';
export {columnHelper} from './index.js';
export type {ColumnHelper, TypedColumnOptions} from './index.js';

type RowId = string | number;

export interface SortingOptions {sort?: Sort[]; onSortChange?: (sort: Sort[]) => void; initialSort?: Sort[]}
export interface SortingState {
  sort: Sort[];
  setSort: (sort: Sort[]) => void;
  /** Ascending, then descending, then unsorted. `multi` keeps the rules of the other columns. */
  toggleSort: (columnId: string, options?: {multi?: boolean}) => void;
  /** Without an ID, clears every rule. */
  clearSort: (columnId?: string) => void;
  getDirection: (columnId: string) => 'asc' | 'desc' | null;
}
export function useSorting(options?: SortingOptions): SortingState;

export interface SelectionOptions {
  selectedIds?: ReadonlySet<RowId>;
  onSelectionChange?: (ids: Set<RowId>) => void;
  initialSelectedIds?: Iterable<RowId>;
  selectionMode?: 'single' | 'multiple';
  /** The rows that `toggleAll` applies to. Keep the array stable. */
  candidateIds?: readonly RowId[];
}
export interface SelectionState {
  selectedIds: ReadonlySet<RowId>;
  setSelectedIds: (ids: Set<RowId>) => void;
  selectedCount: number;
  allSelected: boolean;
  /** Some, but not all: the mixed state of a "select all" checkbox. */
  someSelected: boolean;
  isSelected: (id: RowId) => boolean;
  toggleRow: (id: RowId) => void;
  toggleAll: () => void;
  clearSelection: () => void;
}
export function useSelection(options?: SelectionOptions): SelectionState;

export interface PaginationOptions {
  page?: number; onPageChange?: (page: number) => void; initialPage?: number;
  pageSize?: number; onPageSizeChange?: (size: number) => void; /** Default 25. */ initialPageSize?: number;
}
export interface PaginationState {
  /** Zero based. */
  page: number; pageSize: number; pageCount: number; rowCount: number;
  /** Index of the first row on the page, and the index after its last row. */
  start: number; end: number;
  setPage: (page: number) => void; setPageSize: (size: number) => void;
  previousPage: () => void; nextPage: () => void; canPrevious: boolean; canNext: boolean;
}
export function usePagination(options: PaginationOptions & {rowCount: number}): PaginationState;

export interface EditingOptions<T> {
  columns: readonly GridColumn<T>[];
  getRowId: (row: T) => RowId;
  onCellEdit?: (event: CellEdit<T>) => void;
  onEditError?: (error: unknown) => void;
}
type InputElement = HTMLInputElement | HTMLSelectElement;
export interface EditingState<T> {
  editing: {id: RowId; columnId: string} | null;
  /** The text or checkbox state being edited. */
  draft: string | boolean | undefined;
  /** Message from `parse`, `validate` or `validateAsync`. */
  error: string;
  validating: boolean;
  isEditing: (id: RowId, columnId: string) => boolean;
  /** Returns false when the cell is not editable or another edit is still being checked. */
  startEdit: (row: T, columnId: string) => boolean;
  setDraft: (value: string | boolean) => void;
  commit: () => void;
  cancel: () => void;
  /** Props for an `<input>` or `<select>`: value, focus, Enter to save and Escape to cancel. */
  getInputProps: () => {
    autoFocus?: boolean; type?: string; value?: any; checked?: any;
    'aria-label'?: string; 'aria-invalid'?: boolean; 'aria-busy'?: boolean;
    onChange?: (event: ChangeEvent<any>) => void; onBlur?: (event: FocusEvent<InputElement>) => void; onKeyDown?: (event: KeyboardEvent<InputElement>) => void;
  };
}
export function useEditing<T>(options: EditingOptions<T>): EditingState<T>;

export interface VirtualizationOptions {
  count: number;
  /** Default 36. */
  rowHeight?: number;
  /** Height of one row, for rows that differ. Keep the function stable. */
  getRowHeight?: (index: number) => number | undefined;
  overscan?: number;
  /** Assumed height until the element is measured, and during server rendering. Default 600. */
  initialHeight?: number;
}
export interface VirtualItem {index: number; top: number; height: number}
export function useVirtualization(options: VirtualizationOptions): {
  items: VirtualItem[]; start: number; end: number;
  /** Height of the element inside the container. */
  totalHeight: number;
  scrollToIndex: (index: number) => void;
  containerProps: {ref: RefObject<any>; onScroll: () => void; style: CSSProperties};
};

export interface FilteringOptions {
  query?: string; onQueryChange?: (query: string) => void; initialQuery?: string;
  columnFilters?: Record<string, string>; onColumnFiltersChange?: (filters: Record<string, string>) => void; initialColumnFilters?: Record<string, string>;
  /** Typed filter, combined with the others. Keep it stable. */
  expression?: FilterExpression | null;
}
export interface GroupingOptions {
  groupBy?: string[]; onGroupByChange?: (groupBy: string[]) => void; initialGroupBy?: string[];
  /** Keep it stable. */
  aggregations?: Record<string, Aggregation>;
  expandedIds?: ReadonlySet<string> | 'all'; onExpandedIdsChange?: (ids: Set<string>) => void; initialExpandedIds?: ReadonlySet<string> | 'all';
}
export interface TableSelectionOptions<T> {
  mode?: 'single' | 'multiple';
  selectedIds?: ReadonlySet<RowId>; onSelectionChange?: (ids: Set<RowId>) => void; initialSelectedIds?: Iterable<RowId>;
  isRowSelectable?: (row: T) => boolean;
  /** What "select all" covers. Default `filtered`. */
  selectAll?: 'all' | 'filtered' | 'page';
}
export interface TablioOptions<T> {
  rows: readonly T[];
  columns: readonly GridColumn<T>[];
  /** Default: the row's `id`. */
  getRowId?: (row: T) => RowId;
  /** The server already filtered, sorted and paged `rows`. Pass `rowCount` for paging. */
  manual?: boolean;
  rowCount?: number;
  sorting?: boolean | SortingOptions;
  filtering?: boolean | FilteringOptions;
  grouping?: boolean | GroupingOptions;
  pagination?: boolean | PaginationOptions;
  selection?: boolean | TableSelectionOptions<T>;
  columnState?: readonly GridColumnState[];
  onColumnStateChange?: (state: GridColumnState[]) => void;
  initialColumnState?: readonly GridColumnState[];
  /** Makes columns with `editable` editable. Store the change in your rows. */
  onCellEdit?: (event: CellEdit<T>) => void;
  onEditError?: (error: unknown) => void;
}
export interface TableHeader<T> {
  id: string; column: GridColumn<T>; label: string; width: number;
  content: ReactNode;
  canSort: boolean; direction: 'asc' | 'desc' | null;
  /** With a Shift-click event, keeps the other sorted columns. */
  toggleSort: (event?: {shiftKey?: boolean}) => void;
  /** For the `<th>`. */
  getHeaderProps: () => {scope: 'col'; 'aria-sort'?: 'ascending' | 'descending' | 'none'};
  /** For a `<button>` inside it. */
  getSortProps: () => {type: 'button'; onClick: (event?: {shiftKey?: boolean}) => void; disabled: boolean};
}
export interface TableCell<T> {
  id: string; column: GridColumn<T>; value: unknown;
  /** From the column's `render` or `format`, otherwise the value as text. */
  content: ReactNode;
  isEditing: boolean; startEdit: () => boolean;
}
export interface TableDataRow<T> {
  type: 'row'; id: RowId; index: number; depth: number; row: T;
  isSelected: boolean; canSelect: boolean; toggleSelected: () => void;
  getCells: () => TableCell<T>[];
}
export interface TableGroupRow {
  type: 'group'; id: string; index: number; depth: number; columnId: string; key: unknown; rowCount: number; aggregates: Record<string, unknown>;
  isExpanded: boolean; toggleExpanded: () => void;
}
export type TableRow<T> = TableDataRow<T> | TableGroupRow;
export interface Tablio<T, R = TableRow<T>> {
  headers: TableHeader<T>[];
  /** The rows of the current page. */
  rows: R[];
  /** Visible columns in display order. */
  columns: GridColumn<T>[];
  /** Every row that matches, sorted, before grouping and paging. */
  filteredRows: readonly T[];
  rowCount: number;
  sorting: SortingState;
  filtering: {
    query: string; setQuery: (query: string) => void;
    columnFilters: Record<string, string>; setColumnFilters: (filters: Record<string, string>) => void; setColumnFilter: (columnId: string, value: string | null | undefined) => void;
    clearFilters: () => void;
  };
  grouping: {groupBy: string[]; setGroupBy: (groupBy: string[]) => void; expandedIds: ReadonlySet<string> | 'all'; setExpandedIds: (ids: Set<string>) => void; toggleExpanded: (id: string) => void};
  pagination: PaginationState;
  selection: SelectionState;
  editing: EditingState<T>;
  columnState: {
    state: readonly GridColumnState[]; setState: (state: GridColumnState[]) => void;
    changeColumn: (id: string, patch: Partial<Omit<GridColumnState, 'id'>>) => void;
    /** Every column, including hidden ones. */
    all: (GridColumnState & {column: GridColumn<T>; label: string; toggleHidden: () => void})[];
  };
}
/** The grid's engine without its interface. Without `grouping`, every entry of `rows` is a data row. */
export function useTablio<T>(options: TablioOptions<T> & {grouping?: false}): Tablio<T, TableDataRow<T>>;
export function useTablio<T>(options: TablioOptions<T>): Tablio<T>;
