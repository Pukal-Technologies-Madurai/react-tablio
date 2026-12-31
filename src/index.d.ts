import type {GridColors, GridColorSchemes} from './colors.js';
import type {ReactNode, ReactElement, MutableRefObject, MouseEvent, KeyboardEvent, CSSProperties, ComponentType} from 'react';
import type {Column, ModelOptions, RowTransaction, Sort} from './core.js';
import type {Aggregation, ColumnState, FilterExpression, PivotColumn, PivotValue, PivotResultRow} from './models.js';
import type {FilterLocaleText} from './filters.js';
import type {BlockDatasource, DetailLoader, LevelDatasource, PivotDatasource} from './datasource.js';
export * from './core.js';
export * from './models.js';
/** A plain value, or a stored value with a separate visible label. */
export type GridOption = string | number | {value: string | number; label: string};
export interface GridColumn<T> extends Column<T> {
  editable?: boolean | ((row: T) => boolean);
  /** A built-in editor, or the name of one from the grid's `editors`. */
  editor?: 'text' | 'number' | 'date' | 'select' | 'checkbox' | (string & {});
  editorOptions?: readonly GridOption[];
  renderEditor?: (params: {row: T; value: unknown; onChange: (value: any) => void; onCommit: () => void; onCancel: () => void; error: string; validating: boolean}) => ReactNode;
  valueSetter?: (params: {row: T; value: unknown}) => T;
  filterable?: boolean;
  filterType?: 'text' | 'number' | 'date' | 'select';
  filterOptions?: readonly GridOption[];
  resizable?: boolean;
  /** Number format used by `/excel`, such as `#,##0.00`. */
  excelFormat?: string;
  minWidth?: number;
  maxWidth?: number;
  hidden?: boolean;
  pinned?: 'left' | 'right' | null;
  order?: number;
  parse?: (text: string, row: T) => unknown;
  validate?: (value: unknown, row: T) => string | null | undefined;
  /** Runs after `validate` passes. Resolve to a message to reject the value; the signal aborts superseded checks. */
  validateAsync?: (value: unknown, row: T, context: {signal: AbortSignal}) => Promise<string | null | undefined>;
  /** When this column sits in an expandable column group, show it only while that group is open or closed. */
  groupShow?: 'open' | 'closed';
  format?: (value: unknown, row?: T) => ReactNode;
  render?: (params: {row: T; value: any; rowId: string | number; rowPinned?: RowPinnedSection}) => ReactNode;
  /** Replaces the header text. `header` is still used for accessible names and menus. */
  renderHeader?: (params: {column: GridColumn<T>; label: string; direction: 'asc' | 'desc' | null}) => ReactNode;
}
/** Props of a reusable editor registered in `editors`. The value passed to `onChange` is saved as it is, without parsing. */
export interface GridEditorProps<T = any, V = any> {
  row: T; rowId: string | number; column: GridColumn<T>;
  value: V; onChange: (value: V) => void;
  onCommit: () => void; onCancel: () => void;
  /** Accessible name for the control. */
  label: string;
  error: string; validating: boolean;
}
export type GridEditors<T = any> = Record<string, ComponentType<GridEditorProps<T, any>>>;

/** Column options whose callbacks receive the type of the column's value. */
export interface TypedColumnOptions<T, V> extends Omit<GridColumn<T>, 'id' | 'field' | 'valueGetter' | 'format' | 'render' | 'validate' | 'validateAsync' | 'compare' | 'parse' | 'valueSetter'> {
  format?: (value: V, row?: T) => ReactNode;
  render?: (params: {row: T; value: V; rowId: string | number; rowPinned?: RowPinnedSection}) => ReactNode;
  parse?: (text: string, row: T) => V;
  validate?: (value: V, row: T) => string | null | undefined;
  validateAsync?: (value: V, row: T, context: {signal: AbortSignal}) => Promise<string | null | undefined>;
  valueSetter?: (params: {row: T; value: V}) => T;
  compare?: (a: NonNullable<V>, b: NonNullable<V>) => number;
}
export interface ColumnHelper<T> {
  /** A column that reads one field. The field name is checked and completed by the editor. */
  field<K extends keyof T & string>(field: K, options?: TypedColumnOptions<T, T[K]>): GridColumn<T>;
  /** A column with a calculated value. */
  computed<V>(id: string, valueGetter: (row: T) => V, options?: TypedColumnOptions<T, V>): GridColumn<T>;
}
/** `const column = columnHelper<Person>()`, then `column.field('salary', {format: value => value.toFixed(2)})` knows that `value` is a number. */
export function columnHelper<T>(): ColumnHelper<T>;
export type RowPinnedSection = 'top' | 'bottom';
/** Header-only grouping over flat column IDs. */
export interface GridColumnGroup {
  id: string;
  header?: string;
  children: readonly (string | GridColumnGroup)[];
  /** Initial state when open groups are uncontrolled. */
  openByDefault?: boolean;
  /** Visibility of a nested group within its parent. */
  groupShow?: 'open' | 'closed';
}
export interface GridColumnState extends ColumnState {order?: number}
export interface CellPosition {row: number; col: number}
export interface CellRange {anchor: CellPosition; focus: CellPosition}
export interface CellEdit<T> {id: string | number; row: T; columnId: string; value: unknown}
export type {GridColors, GridColorSchemes} from './colors.js';
export type GridTheme = 'light' | 'dark' | 'auto' | 'minimal' | 'enterprise' | 'spreadsheet' | (string & {});
export type GridDensity = 'compact' | 'comfortable' | 'spacious';
export interface GridState {
  version: 2;
  columns: GridColumnState[];
  sort: Sort[];
  query: string;
  columnFilters: Record<string, string>;
  page: number;
  pageSize: number;
  density: GridDensity;
  selectedIds: (string | number)[];
  /** Present only when the grid has column groups. */
  openColumnGroups?: string[];
  /** Present only for grouped and tree grids. */
  expandedRowIds?: (string | number)[];
  /** Present only when the grid has detail panels. */
  expandedDetailIds?: (string | number)[];
  /** Present only with `enableGrouping`. */
  groupBy?: string[];
  /** Present only with `enableGrouping`. */
  aggregations?: Record<string, Aggregation>;
}
/** Snapshots saved before 0.2.0-beta.1. restoreState upgrades them. */
export type GridStateV1 = Omit<GridState, 'version' | 'expandedRowIds' | 'expandedDetailIds'> & {version: 1};
export interface GridLocaleText {
  rows: string; columns: string; search: string; clearFilters: string; filter: string; all: string;
  selected: string; selectAll: string; selectRow: string; previous: string; next: string; first: string;
  last: string; page: string; of: string; pageSize: string; loading: string; noRows: string; retry: string;
  unpinned: string; pinLeft: string; pinRight: string; moveLeft: string; resize: string; edit: string;
  density: string; compact: string; comfortable: string; spacious: string; fullscreen: string;
  exitFullscreen: string; actions: string; rowNumber: string; expand: string; collapse: string;
  autoSize: string; resetColumns: string; validating: string;
  expandRow: string; collapseRow: string;
  moveRow: string; moveRowSorted: string; rowMoved: string;
  columnMenu: string; sortAscending: string; sortDescending: string; clearSort: string; clearFilter: string;
  unpin: string; moveRight: string; autoSizeColumn: string; hideColumn: string; showAllColumns: string;
  reorderColumn: string; columnMoved: string; back: string;
  groupBy: string; ungroup: string; dropToGroup: string; summary: string; none: string;
  sum: string; avg: string; min: string; max: string; count: string;
  /** Default accessible names of the grid and its paging bar. */
  grid: string; pagination: string;
  /** Shown for a group whose value is empty. */
  emptyGroup: string;
  /** Announced to screen readers after the column name. */
  sortedAscending: string; sortedDescending: string;
  sortCleared: string; detailsOpened: string; detailsClosed: string;
  /** Whole sentences, for languages where a number and one word are not enough: `{count}`, or `{page}` and `{pages}`. */
  rowCount?: LocaleTemplate; selectedCount?: LocaleTemplate; pageStatus?: string;
}
/** Text with placeholders, or one text per plural form of `Intl.PluralRules`. */
export type LocaleTemplate = string | ({other: string} & Partial<Record<'zero' | 'one' | 'two' | 'few' | 'many', string>>);
/** An interface language. Ready-made ones are in `@tablio/react/locales`. */
export interface GridLocale {
  /** BCP 47 tag, such as `de` or `pt-BR`. Formats the numbers of the toolbar and paging bar. */
  code: string;
  direction?: 'ltr' | 'rtl';
  grid?: Partial<GridLocaleText>;
  /** Used by FilterBuilder. */
  filters?: Partial<FilterLocaleText>;
}
export const defaultLocale: Readonly<GridLocaleText>;
export interface GridCellEvent<T> {row: T; rowId: string | number; columnId: string; value: unknown; event: MouseEvent; rowPinned?: RowPinnedSection}
/** Styling for one cell. Use `backgroundColor`, not the `background` shorthand. Size and position cannot be changed. */
export interface CellFormat {style?: CSSProperties; className?: string; /** Tooltip. Do not rely on color alone. */ title?: string}
export interface CellFormatParams<T> {row: T; columnId: string; value: any; rowId?: string | number; rowPinned?: RowPinnedSection}
export type GetCellFormat<T> = (cell: CellFormatParams<T>) => CellFormat | null | undefined;
export interface RowMove {id: string | number; targetId: string | number; position: 'before' | 'after'}
export interface RowReorder<T> extends RowMove {row: T; targetRow: T}
export interface GridApi {
  scrollToRow(index: number): void;
  getDisplayedRowCount(): number;
  getColumnState(): readonly GridColumnState[];
  setColumnState(state: GridColumnState[]): void;
  /** Filtered and sorted rows with the visible columns in display order, for `/excel` and `/print`. */
  getExportData<T = any>(options?: {selectedOnly?: boolean}): {rows: readonly T[]; columns: GridColumn<T>[]};
  exportCsv(options?: {protectFormulas?: boolean; selectedOnly?: boolean}): string;
  copySelection(): Promise<boolean>;
  autoSizeColumns(ids?: string[], sampleSize?: number): void;
  getState(): GridState;
  restoreState(state: GridState | GridStateV1): void;
}
export interface GridPluginMenuItem {
  key: string; label: string; checked?: boolean; disabled?: boolean;
  onSelect?: () => void;
  /** Opens a second page of the menu. */
  items?: GridPluginMenuItem[];
}
/** Extends a grid from outside. Create plugins outside the component, or memoize them: `columns` are rebuilt when they change. */
export interface GridPlugin<T = any> {
  /** Unique within one grid. `setup` runs again only when a name is added or removed. */
  name: string;
  /** Changes, adds or removes columns before the grid reads them. */
  transformColumns?: (columns: readonly GridColumn<T>[]) => readonly GridColumn<T>[];
  /** Editors that columns can use by name. */
  editors?: GridEditors<T>;
  getCellFormat?: GetCellFormat<T>;
  /** Extra entries at the end of a column's header menu. */
  getMenuItems?: (params: {columnId: string; column: GridColumn<T>; api: GridApi}) => (GridPluginMenuItem | null)[] | undefined;
  renderToolbar?: (params: {selectedIds: ReadonlySet<string | number>; rowCount: number; api: GridApi}) => ReactNode;
  renderFooter?: (params: {api: GridApi; rowCount: number; selectedIds: ReadonlySet<string | number>; range: CellRange | null; getRangeValues: () => unknown[]}) => ReactNode;
  /** Height of the footer in pixels. Default 36. */
  footerHeight?: number;
  /** Runs before the grid's own keys. Call `event.preventDefault()` to replace them. */
  onCellKeyDown?: (event: KeyboardEvent<HTMLElement>, cell: {row: T; rowId: string | number; columnId: string; value: unknown; api: GridApi}) => void;
  /** Runs once the grid is mounted. Return a cleanup function if you need one. */
  setup?: (api: GridApi) => void | (() => void);
  /** Runs after the view changes: columns, sorting, filters, paging, selection, grouping or open rows. */
  onStateChange?: (state: GridState, api: GridApi) => void;
}
export interface DataGridProps<T> extends ModelOptions<T> {
  rows?: readonly T[];
  columns: readonly GridColumn<T>[];
  getRowId: (row: T) => string | number;
  height?: number;
  rowHeight?: number;
  overscan?: number;
  onSortChange?: (sort: Sort[]) => void;
  onQueryChange?: (query: string) => void;
  enableRowSelection?: boolean;
  selectionMode?: 'single' | 'multiple';
  selectAllMode?: 'all' | 'filtered' | 'page';
  selectedIds?: ReadonlySet<string | number>;
  onSelectionChange?: (ids: Set<string | number>) => void;
  isRowSelectable?: (row: T) => boolean;
  onCellEdit?: (event: CellEdit<T>) => void;
  onPasteCells?: (changes: CellEdit<T>[]) => void;
  onEditError?: (error: unknown) => void;
  filterExpression?: FilterExpression | null;
  ariaLabel?: string;
  manual?: boolean;
  totalRowCount?: number;
  columnState?: readonly GridColumnState[];
  onColumnStateChange?: (state: GridColumnState[]) => void;
  showToolbar?: boolean;
  pagination?: boolean;
  pageSize?: number;
  page?: number;
  onPageChange?: (page: number) => void;
  pageSizeOptions?: readonly number[];
  onPageSizeChange?: (size: number) => void;
  groupBy?: string[];
  onGroupByChange?: (groupBy: string[]) => void;
  /** Lets users group by a column and choose summaries, from the header menu or by dropping a header on the group bar. Needs client rows; not for trees. */
  enableGrouping?: boolean;
  onAggregationsChange?: (aggregations: Record<string, Aggregation>) => void;
  /** Stretches columns without a saved width when they are narrower than the grid. Default true. */
  fillWidth?: boolean;
  /** Header menu, opened by its button, a right-click or Alt+ArrowDown. Default true. */
  enableColumnMenu?: boolean;
  treeParentId?: (row: T) => string | number | null | undefined;
  aggregations?: Record<string, Aggregation>;
  expandedGroupIds?: ReadonlySet<string | number> | 'all';
  onExpandedGroupIdsChange?: (ids: Set<string | number>) => void;
  cellSelection?: boolean;
  onCellRangeChange?: (range: CellRange) => void;
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  apiRef?: MutableRefObject<GridApi | null>;
  virtualRowCount?: number;
  getRowAt?: (index: number) => T | undefined;
  onViewportChange?: (range: {start: number; end: number}) => void;
  showQuickFilter?: boolean;
  showColumnFilters?: boolean;
  columnFilters?: Record<string, string>;
  onColumnFiltersChange?: (filters: Record<string, string>) => void;
  showRowNumbers?: boolean;
  renderRowActions?: (params: {row: T; value: any; rowId: string | number}) => ReactNode;
  onRowClick?: (params: {row: T; rowId: string | number; event: MouseEvent; rowPinned?: RowPinnedSection}) => void;
  onCellClick?: (params: GridCellEvent<T>) => void;
  onCellContextMenu?: (params: GridCellEvent<T>) => void;
  density?: GridDensity;
  onDensityChange?: (density: GridDensity) => void;
  showDensitySelector?: boolean;
  enableFullscreen?: boolean;
  /** Interface language, text direction and number format. */
  locale?: GridLocale;
  /** Changes single strings. Wins over `locale`. */
  localeText?: Partial<GridLocaleText>;
  /** Default: the direction of `locale`, or else of the page. In RTL, `pinned: 'left'` means the start edge, on the right. */
  direction?: 'ltr' | 'rtl';
  /** What Tab does in a cell. `cells` (default) moves through all cells; `exit` leaves the grid, and arrow keys move between cells. */
  tabNavigation?: 'cells' | 'exit';
  /** A built-in theme, `auto` to follow the operating system, or the name of a theme from `/themes`. */
  theme?: GridTheme;
  /**
   * Your project's colors: one set, or `{light, dark}`. Shades you leave out are derived, so `{primary: '#0f766e'}` is enough.
   * Pair dark colors with `theme="dark"` or `theme="auto"`, which also switch inputs and scrollbars.
   */
  colors?: GridColors | GridColorSchemes;
  className?: string;
  style?: CSSProperties;
  renderToolbar?: (params: {selectedIds: ReadonlySet<string | number>; rowCount: number; clearFilters: () => void}) => ReactNode;
  initialState?: Partial<Omit<GridState, 'version'>> & {version?: 1 | 2};
  /**
   * Per-row height in pixels. Return `undefined` (or a value below 20) to use `rowHeight`.
   * Keep it fast and memoize the function: it runs once per row whenever rows change.
   */
  getRowHeight?: (params: {row: T; rowId: string | number; index: number}) => number | undefined;
  renderDetailPanel?: (params: {row: T; rowId: string | number}) => ReactNode;
  detailRowHeight?: number;
  expandedDetailIds?: ReadonlySet<string | number>;
  onExpandedDetailIdsChange?: (ids: Set<string | number>) => void;
  /** Read-only rows fixed above the body. Excluded from sorting, filtering, grouping, paging, selection and export. */
  pinnedTopRows?: readonly T[];
  /** Read-only rows fixed below the body, with the same exclusions as pinnedTopRows. */
  pinnedBottomRows?: readonly T[];
  columnGroups?: readonly GridColumnGroup[];
  openColumnGroupIds?: ReadonlySet<string>;
  onOpenColumnGroupIdsChange?: (ids: Set<string>) => void;
  /** Called for every rendered cell, so keep it fast. `/formatting` builds one from rules. */
  getCellFormat?: GetCellFormat<T>;
  /** Drag the corner of the cell range to copy or continue its values. Needs `cellSelection` and `onPasteCells`. */
  enableFillHandle?: boolean;
  /** Adds row drag handles. Apply the move to your rows, for example with `moveRow`. */
  onRowReorder?: (move: RowReorder<T>) => void;
  /** Extensions, applied in order. Keep the array stable. */
  plugins?: readonly GridPlugin<T>[];
  /** Reusable editors by name, for `column.editor`. Keep the object stable. */
  editors?: GridEditors<T>;
  /** Replaces the contents of the 40-pixel paging bar. */
  renderPagination?: (params: {page: number; pageCount: number; pageSize: number; rowCount: number; setPage: (page: number) => void; setPageSize: (size: number) => void}) => ReactNode;
  renderNoRows?: () => ReactNode;
  renderLoading?: () => ReactNode;
  renderError?: (params: {error: unknown; retry?: () => void}) => ReactNode;
}
export function DataGrid<T>(props: DataGridProps<T>): ReactElement;
export interface RemoteDataGridProps<T> extends Omit<DataGridProps<T>, 'rows' | 'manual' | 'virtualRowCount' | 'getRowAt' | 'onViewportChange'> {
  /** From createBlockDatasource, createTreeDatasource or createGroupDatasource. Create it once and keep it. */
  datasource: BlockDatasource<T, any> | LevelDatasource<T, any>;
}
export function RemoteDataGrid<T>(props: RemoteDataGridProps<T>): ReactElement;
export interface PivotGridProps<T> extends Omit<DataGridProps<PivotResultRow>, 'rows' | 'columns' | 'getRowId'> {
  rows: readonly T[];
  columns: readonly Column<T>[];
  rowGroupBy?: string[];
  pivotBy: string[];
  values: PivotValue[];
}
export function PivotGrid<T>(props: PivotGridProps<T>): ReactElement;
export interface RemotePivotGridProps extends Omit<RemoteDataGridProps<PivotResultRow>, 'datasource' | 'columns' | 'getRowId'> {
  datasource: PivotDatasource<any>;
  /** Names for the grouping columns. */
  columns?: readonly {id: string; header?: string}[];
  /** Adjusts a generated column, such as its header, width or format. Keep the function stable. */
  getColumn?: (column: PivotColumn) => Partial<GridColumn<PivotResultRow>>;
}
/** A pivot calculated by the server. */
export function RemotePivotGrid(props: RemotePivotGridProps): ReactElement;
export interface RemoteDetailProps<T, D> {
  loader: DetailLoader<T, D>;
  id: string | number;
  row: T;
  children: (params: {data: D; reload: () => void}) => ReactNode;
  renderLoading?: () => ReactNode;
  renderError?: (params: {error: Error; retry: () => void}) => ReactNode;
  loadingText?: string;
  retryText?: string;
}
/** The contents of a detail panel that loads its own data. */
export function RemoteDetail<T, D>(props: RemoteDetailProps<T, D>): ReactElement;

export function useGridHistory<T>(initialRows: readonly T[], options: {
  getRowId: (row: T) => string | number; columns: readonly GridColumn<T>[]; limit?: number;
}): {
  rows: readonly T[]; onCellEdit: (change: CellEdit<T>) => void; onPasteCells: (changes: CellEdit<T>[]) => void;
  undo: () => void; redo: () => void; reset: (rows: readonly T[]) => void;
  onRowReorder: (move: RowMove) => void;
  transaction: (change: RowTransaction<T>) => void;
  canUndo: boolean; canRedo: boolean;
};

export interface BatchChange<T> extends CellEdit<T> {previousValue: unknown}
/** Collects edits as drafts until `save`. `onSave` must store the changes and update `rows`. */
export function useBatchEditing<T>(rows: readonly T[], options: {
  getRowId: (row: T) => string | number; columns: readonly GridColumn<T>[];
  onSave: (changes: BatchChange<T>[]) => void | Promise<unknown>;
}): {
  /** `rows` with the drafts applied. */
  rows: readonly T[]; changes: BatchChange<T>[]; hasChanges: boolean; saving: boolean; error: unknown;
  onCellEdit: (change: CellEdit<T>) => void; onPasteCells: (changes: CellEdit<T>[]) => void;
  /** Resolves to false when `onSave` fails; the drafts are kept. */
  save: () => Promise<boolean>;
  discard: () => void; revertCell: (id: string | number, columnId: string) => void;
  /** Marks unsaved cells. */
  getCellFormat: GetCellFormat<T>;
};
export interface CellSaves<T> {
  onCellEdit: (change: CellEdit<T>) => void; onPasteCells: (changes: CellEdit<T>[]) => void;
  /** Saves edits from your own controls. Resolves to false when the save failed and the cells went back. */
  send: (changes: CellEdit<T>[]) => Promise<boolean>;
  /** Marks cells that are being saved or could not be saved. */
  getCellFormat: GetCellFormat<T>;
  saving: boolean;
  failures: readonly {error: unknown; changes: CellEdit<T>[]}[];
  /** Applies and sends every failed change again. */
  retry: () => Promise<boolean>;
  dismiss: () => void;
}
/** Shows edits at once and rolls them back when `save` rejects. `save` may resolve to the saved rows. */
export function useRemoteEditing<T>(datasource: Pick<BlockDatasource<T, any>, 'optimisticUpdate'>, options: {
  columns: readonly GridColumn<T>[];
  save: (changes: CellEdit<T>[]) => Promise<readonly T[] | void>;
  onError?: (error: unknown, changes: CellEdit<T>[]) => void;
}): CellSaves<T>;
/** The same for rows you own. `save` must update `rows` before it resolves. */
export function useOptimisticEditing<T>(rows: readonly T[], options: {
  getRowId: (row: T) => string | number; columns: readonly GridColumn<T>[];
  save: (changes: CellEdit<T>[]) => Promise<unknown>;
  onError?: (error: unknown, changes: CellEdit<T>[]) => void;
}): CellSaves<T> & {rows: readonly T[]};
/** Returns a new array with one row placed before or after another. */
export function moveRow<T>(rows: readonly T[], getRowId: (row: T) => string | number, move: RowMove): readonly T[];
