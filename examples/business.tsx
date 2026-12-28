import {useMemo, useRef, useState} from 'react';
import {DataGrid, useBatchEditing, moveRow, type FilterExpression, type GridApi, type GridColumn} from '../src/index.js';
import {downloadXlsx, readXlsx, rowsFromSheet} from '../src/excel.js';
import {printRows} from '../src/print.js';
import {FilterBuilder} from '../src/filters.js';
import {combineFormats, createConditionalFormat} from '../src/formatting.js';
import {themeVariables} from '../src/themes.js';

type Order = {id: number; customer: string; status: string; amount: number; due: string};
const initialRows: Order[] = [
  {id: 1, customer: 'Example company', status: 'Open', amount: 125, due: '2026-12-28'},
  {id: 2, customer: 'Second company', status: 'Paid', amount: 900, due: '2027-01-15'},
];
const columns: GridColumn<Order>[] = [
  {id: 'customer', header: 'Customer', editable: true, editor: 'text'},
  {id: 'status', header: 'Status', editable: true, editor: 'select', editorOptions: ['Open', 'Paid'], filterType: 'select', filterOptions: ['Open', 'Paid']},
  {id: 'amount', header: 'Amount', editable: true, editor: 'number', filterType: 'number', excelFormat: '#,##0.00'},
  {id: 'due', header: 'Due', editable: true, editor: 'date', filterType: 'date'},
];
const getRowId = (row: Order) => row.id;
const theme = themeVariables({accent: '#7a3ff2', borderRadius: 8});

export function BusinessExample() {
  const [rows, setRows] = useState<readonly Order[]>(initialRows);
  const [filter, setFilter] = useState<FilterExpression | null>(null);
  const apiRef = useRef<GridApi | null>(null);
  const batch = useBatchEditing(rows, {getRowId, columns, onSave: async changes => {
    // Send `changes` to your server here, then update the rows.
    setRows(previous => previous.map(row => changes.filter(change => change.id === row.id)
      .reduce<Order>((next, change) => ({...next, [change.columnId]: change.value}), row)));
  }});
  const getCellFormat = useMemo(() => combineFormats<Order>(createConditionalFormat<Order>([
    {columnId: 'amount', type: 'scale', colors: ['#ffffff', '#9fd8b4']},
    {columnId: 'status', when: value => value === 'Open', style: {fontWeight: 600}},
  ], columns, rows), batch.getCellFormat), [rows, batch.getCellFormat]);
  const importFile = async (file: File) => {
    const sheet = await readXlsx(file);
    const result = rowsFromSheet<Order>(sheet.rows, columns, {createRow: (record, index) => ({...record, id: Date.now() + index}) as Order});
    if (!result.errors.length) setRows(previous => [...previous, ...result.rows]);
  };
  return <>
    <input type="file" accept=".xlsx" aria-label="Import" onChange={event => {const file = event.target.files?.[0]; if (file) void importFile(file);}} />
    <button onClick={() => {const data = apiRef.current!.getExportData<Order>(); void downloadXlsx('orders', data.rows, data.columns);}}>Excel</button>
    <button onClick={() => {const data = apiRef.current!.getExportData<Order>(); void printRows(data.rows, data.columns, {title: 'Orders', getCellFormat});}}>Print</button>
    <button disabled={!batch.hasChanges || batch.saving} onClick={() => void batch.save()}>Save {batch.changes.length}</button>
    <FilterBuilder columns={columns} value={filter} onChange={setFilter} />
    <DataGrid rows={batch.rows} columns={columns} getRowId={getRowId} apiRef={apiRef} filterExpression={filter} style={theme}
      cellSelection enableFillHandle onCellEdit={batch.onCellEdit} onPasteCells={batch.onPasteCells} getCellFormat={getCellFormat}
      onRowReorder={move => setRows(previous => moveRow(previous, getRowId, move))} />
  </>;
}
