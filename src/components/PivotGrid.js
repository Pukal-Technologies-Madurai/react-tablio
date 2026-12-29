'use client';
import React, {useMemo} from 'react';
import {pivotRows} from '../core/pivot.js';
import {EMPTY} from '../grid/shared.js';
import {DataGrid} from './DataGrid.js';
const h = React.createElement;

const pivotId = row => row.id;
/** Converts the pure pivot result into ordinary virtualized grid rows. */
export function PivotGrid({rows, columns, rowGroupBy = EMPTY, pivotBy, values, ...props}) {
  const pivot = useMemo(() => pivotRows(rows, columns, {rowGroupBy, pivotBy, values}),
    [rows, columns, rowGroupBy, pivotBy, values]);
  const pivotColumns = useMemo(() => [
    ...rowGroupBy.map(id => ({id, header: columns.find(c => c.id === id)?.header ?? id,
      valueGetter: row => row.groupValues[id]})),
    ...pivot.columns.map(column => ({id: column.id,
      header: [...column.pivotValues.map(value => String(value ?? '(empty)')), column.valueColumnId, column.aggregation].join(' / '),
      valueGetter: row => row.values[column.id]})),
  ], [pivot, columns, rowGroupBy]);
  return h(DataGrid, {...props, rows: pivot.rows, columns: pivotColumns, getRowId: pivotId});
}
