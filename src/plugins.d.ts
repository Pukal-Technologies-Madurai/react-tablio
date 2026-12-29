import type {GridPlugin} from './index.js';
export type {GridPlugin, GridPluginMenuItem} from './index.js';

/** Returns the plugin unchanged, after checking its type. */
export function definePlugin<T = any>(plugin: GridPlugin<T>): GridPlugin<T>;

type PersistedField = 'columns' | 'sort' | 'query' | 'columnFilters' | 'pageSize' | 'density' | 'groupBy' | 'aggregations';
/** Remembers the view in localStorage. The selection, page and open rows are not stored. */
export function persistState(options: {
  /** Storage key. Use a different one for each grid. */
  key: string;
  /** Default `window.localStorage`. */
  storage?: Pick<Storage, 'getItem' | 'setItem'>;
  /** Store only these parts. Default: all of them. */
  include?: readonly PersistedField[];
}): GridPlugin<any>;

/** A footer with the row count and, for a selected cell range, its count, sum and average. */
export function statusBar(options?: {
  format?: (value: number) => string;
  labels?: Partial<Record<'rows' | 'selected' | 'count' | 'sum' | 'average', string>>;
}): GridPlugin<any>;
