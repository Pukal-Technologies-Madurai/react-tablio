'use client';
import React, {useMemo, useSyncExternalStore} from 'react';
import {pivotRows} from '../core/pivot.js';
import {EMPTY} from '../grid/shared.js';
import {defaultLocale} from '../locale.js';
import {DataGrid} from './DataGrid.js';
import {RemoteDataGrid} from './RemoteDataGrid.js';
const h = React.createElement;

const pivotId = row => row.id;
const headerOf = (columns, id) => columns.find(column => column.id === id)?.header ?? id;
/** Grid columns for a pivot result: the grouping columns first, then one per generated column. */
const gridColumns = (columns, rowGroupBy, generated, empty) => [
  ...rowGroupBy.map(id => ({id, header: headerOf(columns, id), valueGetter: row => row.groupValues[id]})),
  ...generated.map(column => ({id: column.id,
    header: column.header ?? [...column.pivotValues.map(value => String(value ?? empty)), column.valueColumnId, column.aggregation].join(' / '),
    valueGetter: row => row.values[column.id]})),
];
const emptyText = ({locale, localeText}) => localeText?.emptyGroup ?? locale?.grid?.emptyGroup ?? defaultLocale.emptyGroup;
/** Converts the pure pivot result into ordinary virtualized grid rows. */
export function PivotGrid({rows, columns, rowGroupBy = EMPTY, pivotBy, values, ...props}) {
  const pivot = useMemo(() => pivotRows(rows, columns, {rowGroupBy, pivotBy, values}),
    [rows, columns, rowGroupBy, pivotBy, values]);
  const empty = emptyText(props), pivotColumns = useMemo(() => gridColumns(columns, rowGroupBy, pivot.columns, empty), [pivot, columns, rowGroupBy, empty]);
  return h(DataGrid, {...props, rows: pivot.rows, columns: pivotColumns, getRowId: pivotId});
}

/**
 * A pivot calculated by the server, from createPivotDatasource. The generated columns arrive with the first rows.
 * `columns` gives names to the grouping columns; `getColumn` adjusts a generated one, such as its header or format.
 */
export function RemotePivotGrid({datasource, columns = EMPTY, getColumn, ...props}) {
  const {meta} = useSyncExternalStore(datasource.subscribe, datasource.getSnapshot, datasource.getSnapshot);
  const empty = emptyText(props), pivotColumns = useMemo(() => {
    const {rowGroupBy} = meta?.pivot ?? datasource.getPivot(), list = gridColumns(columns, rowGroupBy, meta?.columns ?? EMPTY, empty);
    return getColumn ? list.map((column, index) => index < rowGroupBy.length ? column : {...column, ...getColumn(meta.columns[index - rowGroupBy.length])}) : list;
  }, [datasource, meta, columns, getColumn, empty]);
  return h(RemoteDataGrid, {...props, datasource, columns: pivotColumns, getRowId: pivotId});
}
