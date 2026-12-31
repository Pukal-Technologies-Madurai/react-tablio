const r=`import { DataGrid, type GridColumn } from '@tablio/react';\r
import { Sparkline } from '@tablio/react/charts';\r
import { themeVariables } from '@tablio/react/themes';\r
import '@tablio/react/style.css';\r
\r
type Track = { rank: number; title: string; artist: string; plays: number[]; moved: number };\r
const rows: Track[] = [\r
  { rank: 1, title: 'Neon Laundry', artist: 'Papaya Club', plays: [3, 5, 4, 8, 11, 15, 19], moved: 2 },\r
  { rank: 2, title: 'Hold the Lift', artist: 'Mina Voss', plays: [16, 17, 15, 18, 17, 18, 17], moved: -1 },\r
  { rank: 3, title: 'Sunday Static', artist: 'The Low Tides', plays: [18, 17, 16, 15, 15, 13, 12], moved: -1 },\r
  { rank: 4, title: 'Bicycle Weather', artist: 'Jun & Ola', plays: [2, 2, 4, 5, 7, 9, 11], moved: 5 },\r
];\r
const columns: GridColumn<Track>[] = [\r
  { id: 'rank', header: 'No.', width: 74, render: ({ value }) => <span style={{ fontSize: 38, fontWeight: 900, letterSpacing: '-.05em' }}>{value}</span> },\r
  { id: 'title', header: 'Track', width: 190, render: ({ row }) => <span style={{ lineHeight: 1.3 }}><strong style={{ fontSize: 17 }}>{row.title}</strong><br />{row.artist}</span> },\r
  { id: 'plays', header: 'This week', width: 130, sortable: false, render: ({ row }) => <Sparkline values={row.plays} width={104} height={30} color="#141414" label={\`Plays of \${row.title}\`} /> },\r
  { id: 'moved', header: 'Move', width: 84, render: ({ value }) => <strong style={{ padding: '3px 9px', borderRadius: 20, background: value > 0 ? '#141414' : '#ffffff', color: value > 0 ? '#ffe14a' : '#141414' }}>{value > 0 ? '▲' : '▼'} {Math.abs(value)}</strong> },\r
];\r
const style = { ...themeVariables({ background: '#ffe14a', foreground: '#141414', headerBackground: '#ff7eb6', headerForeground: '#141414', border: '#141414', accent: '#141414',\r
  hover: '#ffffff66', fontFamily: '"Helvetica Neue", Arial, sans-serif', fontSize: 14 }), borderWidth: 3 };\r
\r
export default function MusicChart() {\r
  return <DataGrid rows={rows} columns={columns} getRowId={row => row.rank} height={346} rowHeight={68} theme="minimal" style={style} ariaLabel="Music chart" />;\r
}\r
`;export{r as default};
