import { DataGrid, type GridColumn } from '@tablio/react';
import { Sparkline } from '@tablio/react/charts';
import { createConditionalFormat } from '@tablio/react/formatting';
import { themeVariables } from '@tablio/react/themes';
import '@tablio/react/style.css';

type Quote = { symbol: string; company: string; price: number; change: number; day: number[] };
const rows: Quote[] = [
  { symbol: 'ALDR', company: 'Alder Systems', price: 212.4, change: 2.8, day: [4, 5, 5, 7, 6, 8, 9, 11] },
  { symbol: 'BRNE', company: 'Brine Energy', price: 48.15, change: -1.9, day: [9, 9, 8, 8, 6, 7, 5, 4] },
  { symbol: 'CMBR', company: 'Cumbria Rail', price: 97.02, change: 0.4, day: [5, 6, 5, 6, 6, 5, 6, 6] },
  { symbol: 'DVLA', company: 'Dovela Homes', price: 31.88, change: -3.6, day: [11, 10, 10, 8, 7, 5, 4, 2] },
  { symbol: 'ESTU', company: 'Estuary Foods', price: 154.7, change: 1.2, day: [4, 4, 6, 5, 7, 7, 8, 8] },
];
const columns: GridColumn<Quote>[] = [
  { id: 'symbol', header: 'Symbol', width: 90, render: ({ value }) => <strong>{value}</strong> },
  { id: 'company', header: 'Company', width: 150 },
  { id: 'price', header: 'Last', width: 90, format: value => Number(value).toFixed(2) },
  { id: 'change', header: 'Change', width: 100, format: value => `${Number(value) > 0 ? '+' : ''}${Number(value).toFixed(1)}%` },
  { id: 'day', header: 'Today', width: 120, sortable: false, render: ({ row }) => <Sparkline values={row.day} width={96} height={24} color={row.change < 0 ? '#ff8d85' : '#58dba0'} label={`${row.company} today`} /> },
];
// The stronger the move, the stronger the color.
const getCellFormat = createConditionalFormat<Quote>([{ type: 'scale', columnId: 'change', colors: ['#c2413a', '#1a212c', '#1c8a5c'], min: -4, max: 4 }], columns);
const style = themeVariables({ background: '#111720', foreground: '#dfe7f1', headerBackground: '#1a212c', headerForeground: '#93a1b5', border: '#242e3c',
  accent: '#7fb0ff', hover: '#7fb0ff14', fontFamily: 'ui-monospace, "Cascadia Mono", Consolas, monospace', fontSize: 13, borderRadius: 6 });

export default function TradingDesk() {
  return <DataGrid rows={rows} columns={columns} getRowId={row => row.symbol} getCellFormat={getCellFormat} height={242} rowHeight={40} theme="dark" style={style} ariaLabel="Trading desk" />;
}
