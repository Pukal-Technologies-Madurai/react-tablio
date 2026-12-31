const r=`import { DataGrid, type GridColumn } from '@tablio/react';\r
import { themeVariables } from '@tablio/react/themes';\r
import '@tablio/react/style.css';\r
\r
type Flight = { id: string; time: string; to: string; gate: string; remark: 'BOARDING' | 'ON TIME' | 'DELAYED' };\r
const rows: Flight[] = [\r
  { id: 'TB 204', time: '09:15', to: 'LISBON', gate: 'A4', remark: 'BOARDING' }, { id: 'TB 871', time: '09:40', to: 'OSLO', gate: 'B12', remark: 'ON TIME' },\r
  { id: 'TB 118', time: '10:05', to: 'NAIROBI', gate: 'C1', remark: 'DELAYED' }, { id: 'TB 530', time: '10:20', to: 'MADURAI', gate: 'A9', remark: 'ON TIME' },\r
  { id: 'TB 662', time: '10:55', to: 'KYOTO', gate: 'B3', remark: 'ON TIME' },\r
];\r
const remarks = { BOARDING: '#8dff9c', 'ON TIME': '#ffd84a', DELAYED: '#ff9a7a' };\r
/** One flap per letter, with the split line across the middle. */\r
const Flaps = ({ text }: { text: string }) => <span aria-label={text} role="img" style={{ display: 'flex', gap: 2 }}>{[...text].map((letter, index) => (\r
  <span key={index} style={{ width: 17, textAlign: 'center', borderRadius: 3, lineHeight: '27px', background: 'linear-gradient(#2c2c2c 48%, #000 48% 52%, #232323 52%)' }}>{letter}</span>\r
))}</span>;\r
const columns: GridColumn<Flight>[] = [\r
  { id: 'time', header: 'TIME', width: 114, render: ({ value }) => <Flaps text={value} /> },\r
  { id: 'to', header: 'TO', width: 162, render: ({ value }) => <Flaps text={value} /> },\r
  { id: 'id', header: 'FLIGHT', width: 96 },\r
  { id: 'gate', header: 'GATE', width: 80 },\r
  { id: 'remark', header: 'REMARK', width: 120, render: ({ row }) => <strong style={{ color: remarks[row.remark] }}>{row.remark}</strong> },\r
];\r
const style = themeVariables({ background: '#141414', foreground: '#ffd84a', headerBackground: '#141414', headerForeground: '#b8b8b8', border: '#292929',\r
  accent: '#ffd84a', hover: '#ffffff0f', fontFamily: 'Consolas, ui-monospace, monospace', fontSize: 16, borderRadius: 8 });\r
\r
export default function DepartureBoard() {\r
  return <DataGrid rows={rows} columns={columns} getRowId={row => row.id} height={278} rowHeight={46} theme="dark" style={style} ariaLabel="Departures" />;\r
}\r
`;export{r as default};
