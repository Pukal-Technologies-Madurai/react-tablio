const e=`import { DataGrid, type GridColumn } from '@tablio/react';\r
import { themeVariables } from '@tablio/react/themes';\r
import '@tablio/react/style.css';\r
\r
type Contract = { ref: string; party: string; type: string; expires: string; state: 'In force' | 'Under review' | 'Lapsed' };\r
const rows: Contract[] = [\r
  { ref: 'C-1042', party: 'Harrow & Finch', type: 'Lease', expires: '2028-03-31', state: 'In force' },\r
  { ref: 'C-1051', party: 'Meridian Freight', type: 'Supply', expires: '2027-01-15', state: 'Under review' },\r
  { ref: 'C-1057', party: 'Oakline Print', type: 'Services', expires: '2026-11-30', state: 'Lapsed' },\r
  { ref: 'C-1063', party: 'Solvay Trust', type: 'Loan', expires: '2031-06-30', state: 'In force' },\r
  { ref: 'C-1070', party: 'Tern Insurance', type: 'Policy', expires: '2027-09-01', state: 'In force' },\r
];\r
const marks = { 'In force': '●', 'Under review': '◐', Lapsed: '○' };\r
const columns: GridColumn<Contract>[] = [\r
  { id: 'ref', header: 'Ref.', width: 78, render: ({ value }) => <span style={{ fontVariantNumeric: 'tabular-nums' }}>{value}</span> },\r
  { id: 'party', header: 'Counterparty', width: 146, render: ({ value }) => <em>{value}</em> },\r
  { id: 'type', header: 'Type', width: 88 },\r
  { id: 'expires', header: 'Expires', width: 116, format: value => new Date(String(value)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) },\r
  { id: 'state', header: 'Status', width: 140, render: ({ row }) => <span><span aria-hidden="true">{marks[row.state]}</span> {row.state}</span> },\r
];\r
const style = { ...themeVariables({ background: '#ffffff', foreground: '#111111', headerForeground: '#555555', border: '#dedede', accent: '#111111',\r
  hover: '#0000000a', fontFamily: '"Palatino Linotype", Palatino, Georgia, serif', fontSize: 15, cellPadding: 14 }), borderColor: 'transparent' };\r
\r
export default function ContractRegister() {\r
  return <DataGrid rows={rows} columns={columns} getRowId={row => row.ref} height={278} rowHeight={46} theme="minimal" style={style} ariaLabel="Contract register" />;\r
}\r
`;export{e as default};
