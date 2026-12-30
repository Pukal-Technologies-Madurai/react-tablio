export interface Column<T> {id:string;field?:keyof T | (string & {});header?:string;width?:number;sortable?:boolean;valueGetter?:(row:T)=>unknown;/** Text matched by quick search. Defaults to the option label, then the value. */searchText?:(row:T)=>string;compare?:(a:any,b:any)=>number}
export type Sort = {id:string;direction:'asc'|'desc'};
export interface ModelOptions<T> {sort?:Sort[];filters?:Record<string,(value:any,row:T)=>boolean>;query?:string}
export function valueOf<T>(row:T,column:Column<T>):unknown;
export function windowRange(count:number,offset:number,viewport:number,size:number,overscan?:number):{start:number;end:number};
export function buildRowModel<T>(rows:readonly T[],columns:readonly Column<T>[],options?:ModelOptions<T>):readonly T[];
export function applyTransaction<T>(rows:readonly T[],getRowId:(row:T)=>string|number,transaction:RowTransaction<T>):T[];
/** Applied in the order remove, update, patch, upsert, add. */
export interface RowTransaction<T> {
  add?: readonly T[];
  /** Where `add` puts its rows. At the end by default. */
  addIndex?: number;
  update?: readonly T[];
  /** Changes some fields of a row and keeps the others. */
  patch?: readonly {id: string | number; changes: Partial<T>}[];
  /** Updates the row, or adds it when its ID is new. */
  upsert?: readonly T[];
  remove?: readonly (string | number)[];
}
/** Joins transactions, oldest first, into one with the same outcome. */
export function mergeTransactions<T>(transactions: readonly RowTransaction<T>[], getRowId: (row: T) => string | number): Required<Omit<RowTransaction<T>, 'addIndex'>>;
export function toCsv<T>(rows:readonly T[],columns:readonly Column<T>[],options?:{protectFormulas?:boolean}):string;
export function aggregate(values:Iterable<unknown>):{count:number;sum:number;min:number|null;max:number|null;mean:number|null};
