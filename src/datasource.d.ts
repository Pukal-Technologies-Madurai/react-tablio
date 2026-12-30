import type {RowTransaction} from './core.js';
import type {PivotColumn, PivotResultRow, PivotValue} from './models.js';
export type JsonValue = null | boolean | number | string | JsonValue[] | {[key: string]: JsonValue};
export interface BlockRequest<Q extends JsonValue = JsonValue> {
  startRow: number;
  endRow: number;
  query: Q;
  signal: AbortSignal;
}
export interface LoadedBlock<T> {rows: T[]; rowCount?: number; /** Anything about the whole result, such as totals. Kept in the snapshot. */ meta?: unknown}
export interface CachedBlock<T> {readonly rows: T[]; readonly startRow: number; readonly rowCount: number | undefined}
export interface DatasourceSnapshot {
  readonly version: number;
  /** Counts reset(). */
  readonly generation: number;
  /** Counts refresh(). */
  readonly refreshes: number;
  readonly disposed: boolean;
  readonly loading: number;
  readonly error: Error | null;
  readonly rowCount: number | undefined;
  readonly meta: any;
  readonly cachedBlocks: readonly number[];
  readonly loadingBlocks: readonly number[];
}
export type RowId = string | number;
export interface OptimisticUpdate<T> {
  /** Keeps the change. Pass the saved rows when the server returned them. */
  commit(rows?: readonly T[]): void;
  /** Takes back this change only. Other edits and live updates of the row stay. */
  rollback(): void;
}
/** Changing rows on the client. Block datasources need the `getRowId` option for this. */
export interface RowChanges<T> {
  /**
   * Applies confirmed changes to the cached rows. Added or removed rows shift the others, so they cause a refresh,
   * as does an upsert of a row that is not in the cache. A changed row keeps its place until the next refresh.
   */
  applyTransaction(transaction: RowTransaction<T>): {updated: number; refreshed: boolean};
  /** Shows changes until they are committed or rolled back. */
  optimisticUpdate(changes: readonly {id: RowId; change: (row: T) => T}[]): OptimisticUpdate<T>;
}
export interface CacheStats {hits: number; misses: number; evictions: number; blocks: number; rows: number; staleBlocks: number}
export interface BlockDatasource<T, Q extends JsonValue = JsonValue> extends RowChanges<T> {
  readonly blockSize: number;
  getBlock(index: number, options?: {signal?: AbortSignal}): Promise<CachedBlock<T>>;
  getRows(startRow: number, endRow: number, options?: {signal?: AbortSignal}): Promise<T[]>;
  peekRow(index: number): T | undefined;
  /** Finds a cached row. */
  findRow(id: RowId): {index: number; row: T} | undefined;
  getCacheStats(): CacheStats;
  /** Loads again while the present rows stay visible. Without a range, everything counts as out of date. */
  refresh(range?: {startRow?: number; endRow?: number}): void;
  getSnapshot(): DatasourceSnapshot;
  subscribe(listener: () => void): () => void;
  /** Drops every row and starts over, for example with another sort. */
  reset(query?: Q): void;
  dispose(): void;
}
export function createBlockDatasource<T, Q extends JsonValue = JsonValue>(options: {
  load(request: BlockRequest<Q>): LoadedBlock<T> | Promise<LoadedBlock<T>>;
  blockSize?: number;
  maxBlocks?: number;
  maxConcurrent?: number;
  maxPending?: number;
  query?: Q;
  getRowId?: (row: T) => RowId;
  /** A number that grows with every change of a row. An older version then never replaces a newer one. */
  getRowVersion?: (row: T) => number;
  /** Milliseconds after which a cached block is loaded again when it is needed. Old rows stay visible meanwhile. */
  maxAge?: number;
  /** Blocks to load ahead in the scroll direction. 0 by default. */
  prefetchBlocks?: number;
}): BlockDatasource<T, Q>;

export interface LevelRequest<Q extends JsonValue = JsonValue> extends BlockRequest<Q> {
  /** 0 for the outermost level. */
  level: number;
}
export interface LevelSnapshot {
  readonly version: number;
  readonly generation: number;
  readonly refreshes: number;
  readonly disposed: boolean;
  readonly loading: number;
  readonly error: Error | null;
  /** Visible rows, counting every open level. */
  readonly rowCount: number;
  readonly expandedIds: ReadonlySet<RowId>;
}
export type LevelEntry<T> = {depth: number; id: RowId} & (
  | {type: 'row'; row: T; treeChildren?: boolean}
  | {type: 'group'; key: unknown; columnId: string; rowCount: number; aggregates: Record<string, unknown>}
  | {type: 'loading'});
/** Nested levels that load when they open. Row IDs must be unique across all levels. */
export interface LevelDatasource<T, Q extends JsonValue = JsonValue> extends RowChanges<T> {
  getSnapshot(): LevelSnapshot;
  subscribe(listener: () => void): () => void;
  /** The entry at a visible position. */
  getEntryAt(index: number): LevelEntry<T> | undefined;
  /** Tells which positions are visible, so their blocks are loaded. RemoteDataGrid calls this. */
  setViewport(range: {start: number; end: number}): void;
  setExpandedIds(ids: Iterable<RowId>): void;
  retry(): void;
  /** Loads again while the present rows stay visible: every level, or only the rows below `parentId`. */
  refresh(options?: {parentId?: RowId | null}): void;
  reset(query?: Q): void;
  dispose(): void;
}
export interface LevelOptions<T, Q extends JsonValue> {
  getRowId: (row: T) => RowId;
  getRowVersion?: (row: T) => number;
  query?: Q;
  expandedIds?: Iterable<RowId>;
  /** Rows per request, 100 by default. */
  blockSize?: number;
  /** Cached blocks per level, 10 by default. */
  maxBlocks?: number;
  /** Requests at the same time, over all levels. */
  maxConcurrent?: number;
  /** Levels kept in memory. Open levels are never dropped. */
  maxLevels?: number;
  maxAge?: number;
}
export interface TreeRequest<T, Q extends JsonValue = JsonValue> extends LevelRequest<Q> {
  /** Null for the outermost rows. */
  parentId: RowId | null;
  parent: T | undefined;
  /** IDs from the outermost row down to the parent. */
  path: RowId[];
}
export function createTreeDatasource<T, Q extends JsonValue = JsonValue>(options: LevelOptions<T, Q> & {
  load(request: TreeRequest<T, Q>): {rows: T[]; rowCount: number} | Promise<{rows: T[]; rowCount: number}>;
  /** Whether a row can be opened. */
  hasChildren: (row: T) => boolean;
}): LevelDatasource<T, Q>;

export interface GroupRequest<Q extends JsonValue = JsonValue> extends LevelRequest<Q> {
  groupBy: string[];
  /** Values of the groups around this level. Answer with rows once it is as long as `groupBy`. */
  groupKeys: unknown[];
}
export interface LoadedGroup {key: unknown; rowCount?: number; aggregates?: Record<string, unknown>}
export type LoadedGroupLevel<T> = {groups: LoadedGroup[]; rowCount: number; rows?: undefined} | {rows: T[]; rowCount: number; groups?: undefined};
export interface GroupDatasource<T, Q extends JsonValue = JsonValue> extends LevelDatasource<T, Q> {
  getGroupBy(): string[];
  /** Closes every group and loads the new grouping. */
  setGroupBy(columnIds: string[]): void;
}
export function createGroupDatasource<T, Q extends JsonValue = JsonValue>(options: LevelOptions<T, Q> & {
  load(request: GroupRequest<Q>): LoadedGroupLevel<T> | Promise<LoadedGroupLevel<T>>;
  groupBy?: string[];
}): GroupDatasource<T, Q>;

export interface PivotDimensions {rowGroupBy?: string[]; pivotBy: string[]; values: PivotValue[]}
export interface RemotePivotColumn extends PivotColumn {header?: string}
export interface LoadedPivot {rows: PivotResultRow[]; columns: RemotePivotColumn[]; rowCount?: number}
export interface PivotDatasource<Q extends JsonValue = JsonValue> extends BlockDatasource<PivotResultRow, Q> {
  getPivot(): Required<PivotDimensions>;
  setPivot(pivot: Partial<PivotDimensions>): void;
}
export function createPivotDatasource<Q extends JsonValue = JsonValue>(options: PivotDimensions & {
  load(request: BlockRequest<Q> & {pivot: Required<PivotDimensions>}): LoadedPivot | Promise<LoadedPivot>;
  query?: Q;
  blockSize?: number;
  maxBlocks?: number;
  maxConcurrent?: number;
  maxPending?: number;
  maxAge?: number;
  prefetchBlocks?: number;
}): PivotDatasource<Q>;

export interface DetailEntry<D> {readonly status: 'loading' | 'ready' | 'error' | 'stale'; readonly data: D | undefined; readonly error: Error | null}
export interface DetailLoader<T, D> {
  peek(id: RowId): DetailEntry<D> | undefined;
  /** Resolves when loading has ended, also after a failure. */
  load(id: RowId, row: T, options?: {force?: boolean}): Promise<void>;
  /** Forgets one record, or all of them. Open panels load again. */
  invalidate(id?: RowId): void;
  subscribe(id: RowId, listener: () => void): () => void;
  dispose(): void;
}
export function createDetailLoader<T, D>(options: {
  load(request: {id: RowId; row: T; signal: AbortSignal}): D | Promise<D>;
  maxEntries?: number;
  maxAge?: number;
}): DetailLoader<T, D>;
