import { useRef, useState } from 'react';
import { DataGrid, type GridApi, type GridColumn } from '@tablio/react';
import { downloadXlsx, readXlsx, rowsFromSheet } from '@tablio/react/excel';
import { printRows } from '@tablio/react/print';
import '@tablio/react/style.css';

type Invoice = { id: number; number: string; customer: string; amount: number; due: string };
const initial: Invoice[] = Array.from({ length: 30 }, (_, index) => ({
  id: index + 1, number: `INV-${1001 + index}`, customer: ['Northwind', 'Contoso', 'Fabrikam'][index % 3],
  amount: 250 + index * 37.5, due: `2027-01-${String(index % 28 + 1).padStart(2, '0')}`,
}));
const columns: GridColumn<Invoice>[] = [
  { id: 'number', header: 'Invoice', width: 140, editor: 'text', validate: value => value ? null : 'Invoice is required' },
  { id: 'customer', header: 'Customer', width: 200, editor: 'text' },
  { id: 'amount', header: 'Amount', width: 140, editor: 'number', excelFormat: '#,##0.00', format: value => Number(value).toFixed(2),
    validate: value => typeof value === 'number' && value >= 0 ? null : 'Amount must be zero or more' },
  { id: 'due', header: 'Due', width: 140, editor: 'date' },
];
const getRowId = (row: Invoice) => row.id;

export default function ExcelPrintExample() {
  const [rows, setRows] = useState(initial);
  const [message, setMessage] = useState('Exports use the current filters, sorting and visible columns.');
  const apiRef = useRef<GridApi | null>(null);

  // Every action can fail (a damaged file, a blocked dialog), so report it in one place.
  async function run(action: () => Promise<string>) {
    try { setMessage(await action()); } catch (cause) { setMessage(cause instanceof Error ? cause.message : String(cause)); }
  }
  const exportExcel = () => run(async () => {
    const data = apiRef.current!.getExportData<Invoice>();
    await downloadXlsx('invoices', data.rows, data.columns, { sheetName: 'Invoices' });
    return `Exported ${data.rows.length} rows.`;
  });
  const print = () => run(async () => {
    const data = apiRef.current!.getExportData<Invoice>();
    await printRows(data.rows, data.columns, { title: 'Invoices', subtitle: `${data.rows.length} invoices` });
    return 'Print dialog closed.';
  });
  const importExcel = (file: File) => run(async () => {
    const sheet = await readXlsx(file);
    const nextId = Math.max(0, ...rows.map(getRowId)) + 1;
    const result = rowsFromSheet<Invoice>(sheet.rows, columns, { createRow: (record, index) => ({ ...record, id: nextId + index }) as Invoice });
    if (result.missingColumns.length) return `Missing columns: ${result.missingColumns.join(', ')}. Nothing was imported.`;
    if (result.errors.length) return `Row ${result.errors[0].row}: ${result.errors[0].message}. Nothing was imported.`;
    setRows(previous => [...previous, ...result.rows]);
    return `Imported ${result.rows.length} rows.`;
  });

  return <>
    <div className="demo-controls">
      <button className="button primary" onClick={exportExcel}>Export to Excel</button>
      <button className="button subtle" onClick={print}>Print or save as PDF</button>
      <label className="push-right">Import .xlsx<input type="file" accept=".xlsx" onChange={event => {
        const file = event.target.files?.[0];
        event.target.value = ''; // Allows choosing the same file again.
        if (file) void importExcel(file);
      }} /></label>
    </div>
    <DataGrid rows={rows} columns={columns} getRowId={getRowId} apiRef={apiRef} ariaLabel="Invoices" height={460} showToolbar showQuickFilter />
    <p className="demo-feedback" role="status">{message}</p>
  </>;
}
