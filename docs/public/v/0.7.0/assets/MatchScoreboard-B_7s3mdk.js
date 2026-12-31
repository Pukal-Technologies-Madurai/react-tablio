const e=`import { useState } from 'react';\r
import { DataGrid, type GridColumn } from '@tablio/react';\r
import { themeVariables } from '@tablio/react/themes';\r
import '@tablio/react/style.css';\r
\r
type Player = { id: number; squad: string; name: string; kills: number; deaths: number; ping: number };\r
const rows: Player[] = [\r
  { id: 1, squad: 'Attackers', name: 'nova', kills: 24, deaths: 11, ping: 18 }, { id: 2, squad: 'Attackers', name: 'quietstorm', kills: 19, deaths: 14, ping: 32 },\r
  { id: 3, squad: 'Attackers', name: 'pixl', kills: 12, deaths: 16, ping: 41 }, { id: 4, squad: 'Defenders', name: 'hexane', kills: 21, deaths: 15, ping: 24 },\r
  { id: 5, squad: 'Defenders', name: 'orbit', kills: 15, deaths: 17, ping: 67 }, { id: 6, squad: 'Defenders', name: 'moth', kills: 9, deaths: 19, ping: 112 },\r
];\r
const side = (row: Player) => row.squad === 'Attackers' ? '#ff8a5c' : '#5ce1d3';\r
const columns: GridColumn<Player>[] = [\r
  { id: 'squad', header: 'Squad', width: 146 },\r
  { id: 'name', header: 'Player', width: 118, render: ({ row, value }) => <strong style={{ color: side(row) }}>{value}</strong> },\r
  { id: 'kills', header: 'Kills', width: 80 },\r
  { id: 'deaths', header: 'Deaths', width: 106 },\r
  { id: 'ping', header: 'Ping', width: 90, render: ({ value }) => <span style={{ color: value > 100 ? '#ff8080' : value > 60 ? '#ffd56b' : '#8df0a8' }}>{value} ms</span> },\r
];\r
const groupBy = ['squad'];\r
const aggregations = { kills: 'sum', deaths: 'sum' } as const;\r
const style = themeVariables({ background: '#10202c', foreground: '#e4f0f5', headerBackground: '#0a161f', headerForeground: '#8fb0c0', surface: '#1a3140', border: '#1f3746',\r
  accent: '#5ce1d3', secondary: '#5ce1d3', hover: '#5ce1d314', fontFamily: 'Bahnschrift, "DIN Alternate", system-ui, sans-serif', fontSize: 15 });\r
\r
export default function MatchScoreboard() {\r
  const [open, setOpen] = useState<ReadonlySet<string | number> | 'all'>('all');\r
  return <DataGrid rows={rows} columns={columns} getRowId={row => row.id} height={326} rowHeight={36} theme="dark" groupBy={groupBy} aggregations={aggregations}\r
    expandedGroupIds={open} onExpandedGroupIdsChange={setOpen} style={style} ariaLabel="Match scoreboard" />;\r
}\r
`;export{e as default};
