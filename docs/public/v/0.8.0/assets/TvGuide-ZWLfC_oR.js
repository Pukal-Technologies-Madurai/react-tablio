const e=`import { useState } from 'react';\r
import { DataGrid, type GridColumn } from '@tablio/react';\r
import { themeVariables } from '@tablio/react/themes';\r
import '@tablio/react/style.css';\r
\r
type Show = { id: number; channel: string; time: string; title: string; kind: 'Film' | 'Live' | 'Series' | 'News' };\r
const rows: Show[] = [\r
  { id: 1, channel: 'One', time: '18:00', title: 'Evening Report', kind: 'News' }, { id: 2, channel: 'One', time: '19:00', title: 'The Glass Orchard', kind: 'Series' },\r
  { id: 3, channel: 'One', time: '21:00', title: 'Last Ferry Home', kind: 'Film' }, { id: 4, channel: 'Arena', time: '18:30', title: 'Track Cycling', kind: 'Live' },\r
  { id: 5, channel: 'Arena', time: '20:30', title: 'Harbour City v Vale', kind: 'Live' },\r
];\r
const kinds = { Film: '#ffd0e0', Live: '#ffdb8a', Series: '#c9d8ff', News: '#cdeee0' };\r
const columns: GridColumn<Show>[] = [\r
  { id: 'channel', header: 'Channel', width: 120 },\r
  { id: 'time', header: 'Time', width: 80, render: ({ value }) => <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{value}</strong> },\r
  { id: 'title', header: 'Programme', width: 210 },\r
  { id: 'kind', header: 'Kind', width: 100, render: ({ row }) => <span style={{ padding: '4px 11px', borderRadius: 14, background: kinds[row.kind], color: '#1c2150', fontWeight: 600, fontSize: 13 }}>{row.kind}</span> },\r
];\r
const groupBy = ['channel'];\r
const style = themeVariables({ background: '#f7f8ff', foreground: '#1c2150', headerBackground: '#2f3aa8', headerForeground: '#ffffff', surface: '#e2e6ff', border: '#dde1fb',\r
  accent: '#2f3aa8', secondary: '#2f3aa8', hover: '#2f3aa80d', fontFamily: 'Verdana, system-ui, sans-serif', fontSize: 13, borderRadius: 14 });\r
\r
export default function TvGuide() {\r
  const [open, setOpen] = useState<ReadonlySet<string | number> | 'all'>('all');\r
  return <DataGrid rows={rows} columns={columns} getRowId={row => row.id} height={338} rowHeight={42} groupBy={groupBy}\r
    expandedGroupIds={open} onExpandedGroupIdsChange={setOpen} style={style} ariaLabel="TV guide" />;\r
}\r
`;export{e as default};
