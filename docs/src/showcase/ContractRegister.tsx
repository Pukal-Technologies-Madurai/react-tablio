import { DataGrid, type GridColumn } from '@tablio/react';
import { themeVariables } from '@tablio/react/themes';
import '@tablio/react/style.css';

type Contract = { ref: string; party: string; type: string; expires: string; state: 'In force' | 'Under review' | 'Lapsed' };
const rows: Contract[] = [
  { ref: 'C-1042', party: 'Harrow & Finch', type: 'Lease', expires: '2028-03-31', state: 'In force' },
  { ref: 'C-1051', party: 'Meridian Freight', type: 'Supply', expires: '2027-01-15', state: 'Under review' },
  { ref: 'C-1057', party: 'Oakline Print', type: 'Services', expires: '2026-11-30', state: 'Lapsed' },
  { ref: 'C-1063', party: 'Solvay Trust', type: 'Loan', expires: '2031-06-30', state: 'In force' },
  { ref: 'C-1070', party: 'Tern Insurance', type: 'Policy', expires: '2027-09-01', state: 'In force' },
];
const marks = { 'In force': '●', 'Under review': '◐', Lapsed: '○' };
const columns: GridColumn<Contract>[] = [
  { id: 'ref', header: 'Ref.', width: 78, render: ({ value }) => <span style={{ fontVariantNumeric: 'tabular-nums' }}>{value}</span> },
  { id: 'party', header: 'Counterparty', width: 146, render: ({ value }) => <em>{value}</em> },
  { id: 'type', header: 'Type', width: 88 },
  { id: 'expires', header: 'Expires', width: 116, format: value => new Date(String(value)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) },
  { id: 'state', header: 'Status', width: 140, render: ({ row }) => <span><span aria-hidden="true">{marks[row.state]}</span> {row.state}</span> },
];
const style = { ...themeVariables({ background: '#ffffff', foreground: '#111111', headerForeground: '#555555', border: '#dedede', accent: '#111111',
  hover: '#0000000a', fontFamily: '"Palatino Linotype", Palatino, Georgia, serif', fontSize: 15, cellPadding: 14 }), borderColor: 'transparent' };

export default function ContractRegister() {
  return <DataGrid rows={rows} columns={columns} getRowId={row => row.ref} height={278} rowHeight={46} theme="minimal" style={style} ariaLabel="Contract register" />;
}
