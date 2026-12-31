import type {GridColors, GridColorSchemes} from './colors.js';
import type {ReactElement} from 'react';
import type {FilterExpression} from './models.js';
import type {GridLocale} from './index.js';
export interface FilterBuilderColumn {
  id: string;
  header?: string;
  filterable?: boolean;
  /** `select` columns offer checkboxes for `filterOptions`, or `editorOptions` without them. */
  filterType?: 'text' | 'number' | 'date' | 'select';
  filterOptions?: readonly (string | number | {value: string | number; label: string})[];
  editorOptions?: readonly (string | number | {value: string | number; label: string})[];
}
export interface FilterLocaleText {
  label: string; group: string; match: string; all: string; any: string; none: string; notAll: string;
  column: string; operator: string; value: string; from: string; to: string; values: string;
  addRule: string; addGroup: string; remove: string; removeGroup: string; clear: string;
  incomplete: string; invalidRange: string; empty: string;
  contains: string; notContains: string; startsWith: string; endsWith: string;
  equals: string; notEqual: string; lessThan: string; lessThanOrEqual: string; greaterThan: string; greaterThanOrEqual: string;
  before: string; onOrBefore: string; after: string; onOrAfter: string; between: string;
  in: string; notIn: string; blank: string; notBlank: string;
}
export const defaultFilterLocale: Readonly<FilterLocaleText>;
export interface FilterBuilderProps {
  columns: readonly FilterBuilderColumn[];
  /** Omit for an uncontrolled builder. */
  value?: FilterExpression | null;
  /** Receives a valid expression, or null when no condition is complete. */
  onChange?: (expression: FilterExpression | null) => void;
  /** The same `locale` as the grid. */
  locale?: GridLocale;
  /** Changes single strings. Wins over `locale`. */
  localeText?: Partial<FilterLocaleText>;
  /** Default: the direction of `locale`, or else of the page. */
  direction?: 'ltr' | 'rtl';
  /** How deep groups can be nested. Defaults to 3. */
  maxDepth?: number;
  /** Match the grid's `theme`. */
  theme?: 'light' | 'dark' | 'auto' | (string & {});
  /** Match the grid's `colors`. */
  colors?: GridColors | GridColorSchemes;
  className?: string;
}
export function FilterBuilder(props: FilterBuilderProps): ReactElement;
