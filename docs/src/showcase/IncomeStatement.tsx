import { DataGrid, type GridColumn, type GridColumnGroup } from '@tablio/react';
import { themeVariables } from '@tablio/react/themes';
import '@tablio/react/style.css';

type Line = { id: string; item: string; q1: number; q2: number; q3: number; q4: number };
const rows: Line[] = [
  { id: 'subs', item: 'Subscriptions', q1: 4210, q2: 4480, q3: 4935, q4: 5320 },
  { id: 'serv', item: 'Services', q1: 1180, q2: 1240, q3: 1105, q4: 1390 },
  { id: 'cogs', item: 'Cost of sales', q1: -1460, q2: -1525, q3: -1610, q4: -1745 },
  { id: 'rnd', item: 'Research', q1: -1220, q2: -1265, q3: -1340, q4: -1385 },
  { id: 'admin', item: 'Administration', q1: -640, q2: -655, q3: -690, q4: -702 },
];
const sum = (key: 'q1' | 'q2' | 'q3' | 'q4') => rows.reduce((total, row) => total + row[key], 0);
const totals: Line[] = [{ id: 'net', item: 'Operating profit', q1: sum('q1'), q2: sum('q2'), q3: sum('q3'), q4: sum('q4') }];
// Accountants write negative amounts in brackets.
const amount = (value: unknown) => <span style={{ width: 62, textAlign: 'right', fontVariantNumeric: 'lining-nums tabular-nums' }}>
  {Number(value) < 0 ? `(${Math.abs(Number(value)).toLocaleString('en-US')})` : Number(value).toLocaleString('en-US')}</span>;
const quarter = (id: 'q1' | 'q2' | 'q3' | 'q4', header: string): GridColumn<Line> => ({ id, header, width: 100, format: amount });
const columns: GridColumn<Line>[] = [
  { id: 'item', header: 'USD thousands', width: 170 },
  quarter('q1', 'Q1'), quarter('q2', 'Q2'), quarter('q3', 'Q3'), quarter('q4', 'Q4'),
];
const columnGroups: GridColumnGroup[] = [{ id: 'h1', header: 'First half', children: ['q1', 'q2'] }, { id: 'h2', header: 'Second half', children: ['q3', 'q4'] }];
const style = themeVariables({ background: '#ffffff', foreground: '#1b2434', headerBackground: '#14284b', headerForeground: '#ffffff', surface: '#e9edf5',
  border: '#d5dbe6', accent: '#14284b', hover: '#14284b0d', fontFamily: 'Georgia, serif', fontSize: 14 });

export default function IncomeStatement() {
  return <DataGrid rows={rows} columns={columns} columnGroups={columnGroups} getRowId={row => row.id} pinnedBottomRows={totals}
    height={308} rowHeight={38} style={style} ariaLabel="Income statement" />;
}
