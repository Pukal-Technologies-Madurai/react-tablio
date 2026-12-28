import React, {useEffect, useRef} from 'react';
import {optionList} from './values.js';
export {optionList, parseEditorValue} from './values.js';
const h = React.createElement;

export const defaultLocale = Object.freeze({
  rows: 'rows', columns: 'Columns', search: 'Search rows', clearFilters: 'Clear filters',
  filter: 'Filter', all: 'All', selected: 'selected', selectAll: 'Select all rows', selectRow: 'Select row',
  previous: 'Previous', next: 'Next', first: 'First', last: 'Last', page: 'Page', of: 'of', pageSize: 'Rows per page',
  loading: 'Loading…', noRows: 'No rows', retry: 'Retry', unpinned: 'Unpinned', pinLeft: 'Pin left', pinRight: 'Pin right',
  moveLeft: 'Move left', resize: 'Resize', edit: 'Edit', density: 'Density', compact: 'Compact', comfortable: 'Comfortable', spacious: 'Spacious',
  fullscreen: 'Full screen', exitFullscreen: 'Exit full screen', actions: 'Actions', rowNumber: '#',
  expand: 'Expand details', collapse: 'Collapse details', autoSize: 'Auto size columns', resetColumns: 'Reset columns', validating: 'Validating…',
  expandRow: 'Expand row', collapseRow: 'Collapse row',
  moveRow: 'Move row', moveRowSorted: 'Clear sorting to move rows', rowMoved: 'Row moved to position',
  columnMenu: 'Column menu', sortAscending: 'Sort ascending', sortDescending: 'Sort descending', clearSort: 'Clear sort', clearFilter: 'Clear filter',
  unpin: 'Unpin', moveRight: 'Move right', autoSizeColumn: 'Auto size', hideColumn: 'Hide column', showAllColumns: 'Show all columns',
  reorderColumn: 'Reorder', columnMoved: 'moved to position', back: 'Back',
  groupBy: 'Group by', ungroup: 'Ungroup', dropToGroup: 'Drag a column here to group rows', summary: 'Summary', none: 'None',
  sum: 'Sum', avg: 'Average', min: 'Minimum', max: 'Maximum', count: 'Count',
});

/** Upgrades older snapshots. Version 1 had no expansion fields, so none are invented here. */
export function migrateGridState(state) {
  if (state?.version === 1) return {...state, version: 2};
  if (state?.version !== 2) throw new Error('Unsupported grid state version');
  return state;
}

/** Runs asynchronous checks with bounded concurrency and stops at the first failure. */
export async function validateChangesAsync(checks, signal, concurrency = 8) {
  let next = 0, failed = false;
  const run = async () => {
    while (next < checks.length && !failed && !signal.aborted) {
      const check = checks[next++];
      try {
        const message = await check(signal);
        if (message) throw new Error(message);
      } catch (cause) {failed = true; throw cause;}
    }
  };
  await Promise.all(Array.from({length: Math.min(concurrency, checks.length)}, run));
}

export function SelectionCheckbox({mixed, ...props}) {
  const ref = useRef(null);
  useEffect(() => {if (ref.current) ref.current.indeterminate = !!mixed;}, [mixed]);
  return h('input', {...props, ref, type: 'checkbox', 'aria-checked': mixed ? 'mixed' : props.checked});
}

/** Small inputs compile into the same typed filter engine as programmatic filters. */
export function columnFiltersToExpression(filters, columns) {
  const conditions = [];
  for (const column of columns) {
    if (!Object.prototype.hasOwnProperty.call(filters, column.id)) continue;
    const value = filters[column.id];
    if (value === undefined || value === '') continue;
    const type = column.filterType ?? 'text';
    if (type === 'number') {
      const number = Number(value);
      if (Number.isFinite(number)) conditions.push({type, columnId: column.id, operator: 'equals', value: number});
    } else if (type === 'date') conditions.push({type, columnId: column.id, operator: 'equals', value: String(value)});
    else conditions.push({type: 'text', columnId: column.id, operator: type === 'select' ? 'equals' : 'contains', value: String(value)});
  }
  return {type: 'and', conditions};
}

export function ColumnFilter({column, value, onChange, locale}) {
  if (column.filterable === false || column.internal) return null;
  const common = {'aria-label': `${locale.filter} ${column.header ?? column.id}`, value: value ?? '',
    onChange: event => onChange(event.target.value), onKeyDown: event => event.stopPropagation()};
  if (column.filterType === 'select') return h('select', common,
    h('option', {value: ''}, locale.all),
    optionList(column.filterOptions).map(option => h('option', {key: option.key, value: option.key}, option.label)));
  return h('input', {...common, type: ['number', 'date'].includes(column.filterType) ? column.filterType : 'search'});
}

export function resolvedColumnState(columns, state) {
  const overrides = new Map(state.map(item => [item.id, item]));
  return columns.map((column, index) => {
    const value = {...column, ...overrides.get(column.id)};
    return {id: column.id, width: Math.max(value.minWidth ?? 48, Math.min(value.width ?? 160, value.maxWidth ?? 2000)),
      hidden: !!value.hidden, pinned: value.pinned ?? null, order: value.order ?? index};
  });
}

export function validateColumnState(state, columns) {
  if (!Array.isArray(state)) throw new TypeError('Column state must be an array');
  const allowed = new Set(columns.map(column => column.id)), seen = new Set();
  return state.filter(item => allowed.has(item?.id)).map(item => {
    if (seen.has(item.id)) throw new Error(`Duplicate column state: ${item.id}`);
    seen.add(item.id);
    if (item.width !== undefined && (!Number.isFinite(item.width) || item.width < 1)) throw new RangeError('Invalid column width');
    if (item.order !== undefined && !Number.isFinite(item.order)) throw new RangeError('Invalid column order');
    if (item.pinned != null && !['left', 'right'].includes(item.pinned)) throw new TypeError('Invalid column pin');
    return {id: item.id, ...(item.width !== undefined && {width: item.width}),
      ...(item.order !== undefined && {order: item.order}), ...(item.hidden !== undefined && {hidden: !!item.hidden}),
      ...(item.pinned !== undefined && {pinned: item.pinned})};
  });
}

/** Saved state lists every width. A width that equals its default is left out, so it can still stretch. */
export function withoutDefaultWidths(state, columns) {
  const defaults = new Map(columns.map(column => [column.id, column.width ?? 160]));
  return state.map(({width, ...item}) => width === undefined || width === defaults.get(item.id) ? item : {...item, width});
}
