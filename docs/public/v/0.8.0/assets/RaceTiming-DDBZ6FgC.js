const r=`import { DataGrid, type GridColumn } from '@tablio/react';\r
import { themeVariables } from '@tablio/react/themes';\r
import '@tablio/react/style.css';\r
\r
type Lap = { pos: number; driver: string; color: string; gap: string; last: string; best: 'overall' | 'personal' | 'none'; tyre: 'S' | 'M' | 'H' };\r
const rows: Lap[] = [\r
  { pos: 1, driver: 'KOVAČ', color: '#ff5a36', gap: 'Leader', last: '1:18.204', best: 'overall', tyre: 'S' },\r
  { pos: 2, driver: 'ADEYEMI', color: '#37c6ff', gap: '+1.382', last: '1:18.611', best: 'personal', tyre: 'M' },\r
  { pos: 3, driver: 'LINDQVIST', color: '#ffd23b', gap: '+4.097', last: '1:19.020', best: 'none', tyre: 'M' },\r
  { pos: 4, driver: 'TANAKA', color: '#3fe08f', gap: '+9.540', last: '1:18.733', best: 'personal', tyre: 'H' },\r
  { pos: 5, driver: 'DUARTE', color: '#ff5a36', gap: '+12.218', last: '1:19.415', best: 'none', tyre: 'S' },\r
  { pos: 6, driver: 'WHITLOCK', color: '#37c6ff', gap: '+18.906', last: '1:19.377', best: 'none', tyre: 'H' },\r
];\r
const lap = { overall: '#d58bff', personal: '#4fe38a', none: '#ffd84d' };\r
const tyre = { S: '#ff4d4d', M: '#ffd23b', H: '#ffffff' };\r
const columns: GridColumn<Lap>[] = [\r
  { id: 'pos', header: 'Pos', width: 60, render: ({ value }) => <strong style={{ fontSize: 17 }}>{value}</strong> },\r
  { id: 'driver', header: 'Driver', width: 150, render: ({ row }) => <span style={{ borderLeft: \`5px solid \${row.color}\`, paddingLeft: 9, fontWeight: 700, letterSpacing: '.04em' }}>{row.driver}</span> },\r
  { id: 'gap', header: 'Gap', width: 95 },\r
  { id: 'last', header: 'Last lap', width: 105, render: ({ row }) => <span style={{ color: lap[row.best] }}>{row.last}</span> },\r
  { id: 'tyre', header: 'Tyre', width: 64, render: ({ row }) => <b style={{ display: 'grid', placeItems: 'center', width: 24, height: 24, borderRadius: '50%', border: \`3px solid \${tyre[row.tyre]}\`, fontSize: 11 }}>{row.tyre}</b> },\r
];\r
const style = themeVariables({ background: '#0b0c0f', foreground: '#f4f5f7', headerBackground: '#17191f', headerForeground: '#9aa1ad', border: '#22252d',\r
  accent: '#d58bff', hover: '#ffffff14', fontFamily: 'Consolas, ui-monospace, monospace', fontSize: 14, cellPadding: 12 });\r
\r
export default function RaceTiming() {\r
  return <DataGrid rows={rows} columns={columns} getRowId={row => row.pos} height={268} rowHeight={38} theme="dark" style={style} ariaLabel="Race timing" />;\r
}\r
`;export{r as default};
