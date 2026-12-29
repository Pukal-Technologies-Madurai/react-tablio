'use client';
import {useMemo} from 'react';
import {columnFiltersToExpression} from '../core/column-filters.js';
import {valueOf} from '../core/columns.js';
import {compileFilter} from '../core/filtering.js';
import {buildRowModel} from '../core/sorting.js';
import {optionList} from '../values.js';

/** Quick search should find the text people see, so labelled options are searched by label. */
function withSearchText(column) {
  if (column.searchText || ![column.filterOptions, column.editorOptions].some(list => list?.some(option => option?.label !== undefined))) return column;
  const labels = new Map(optionList(column.editorOptions).concat(optionList(column.filterOptions)).map(option => [option.key, option.label]));
  return {...column, searchText: row => {const value = valueOf(row, column); return labels.get(String(value)) ?? String(value ?? '');}};
}

/** Filters, searches and sorts rows. `manual` returns them as they are, for data the server has already prepared. */
export function useRowModel({rows, columns, sort, query, filters, filterExpression, columnFilters, manual}) {
  const filtered = useMemo(() => {
    if (manual || (!filterExpression && !Object.keys(columnFilters).length)) return rows;
    return rows.filter(compileFilter({type: 'and', conditions: [
      ...(filterExpression ? [filterExpression] : []), columnFiltersToExpression(columnFilters, columns)]}, columns));
  }, [rows, columns, filterExpression, columnFilters, manual]);
  const searchable = useMemo(() => columns.map(withSearchText), [columns]);
  return useMemo(() => manual ? rows : buildRowModel(filtered, searchable, {sort, filters, query}),
    [rows, filtered, searchable, sort, filters, query, manual]);
}
