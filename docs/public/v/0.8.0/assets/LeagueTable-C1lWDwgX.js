const e=`import { DataGrid, type GridColumn } from '@tablio/react';\r
import { themeVariables } from '@tablio/react/themes';\r
import '@tablio/react/style.css';\r
\r
type Team = { place: number; team: string; played: number; difference: number; points: number; form: string };\r
const rows: Team[] = [\r
  { place: 1, team: 'Harbour City', played: 19, difference: 24, points: 43, form: 'WWDWW' },\r
  { place: 2, team: 'Northgate Rovers', played: 19, difference: 19, points: 41, form: 'WWWLW' },\r
  { place: 3, team: 'Vale United', played: 18, difference: 11, points: 36, form: 'DWWDL' },\r
  { place: 4, team: 'Ironbridge', played: 19, difference: 7, points: 33, form: 'LWDWW' },\r
  { place: 5, team: 'Kestrel Athletic', played: 19, difference: -2, points: 27, form: 'LDLWD' },\r
  { place: 6, team: 'Marsh Town', played: 18, difference: -14, points: 16, form: 'LLDLL' },\r
];\r
const result: Record<string, [string, string]> = { W: ['#b9f36b', '#12351f'], D: ['#d7e3da', '#12351f'], L: ['#ff8f7d', '#3d0d06'] };\r
const columns: GridColumn<Team>[] = [\r
  // The stripe marks the promotion places and the relegation place.\r
  { id: 'place', header: '#', width: 56, render: ({ value }) => <strong style={{ boxShadow: \`-14px 0 0 -8px \${value <= 2 ? '#b9f36b' : value === 6 ? '#ff8f7d' : 'transparent'}\` }}>{value}</strong> },\r
  { id: 'team', header: 'Club', width: 170, render: ({ value }) => <strong>{value}</strong> },\r
  { id: 'played', header: 'P', width: 56 },\r
  { id: 'difference', header: 'GD', width: 64, format: value => Number(value) > 0 ? \`+\${value}\` : String(value).replace('-', '−') },\r
  { id: 'points', header: 'Pts', width: 68, render: ({ value }) => <strong style={{ fontSize: 18, color: '#b9f36b' }}>{value}</strong> },\r
  { id: 'form', header: 'Last five', width: 150, sortable: false, render: ({ row }) => <span style={{ display: 'flex', gap: 4 }}>{[...row.form].map((letter, index) => (\r
    <b key={index} style={{ display: 'grid', placeItems: 'center', width: 22, height: 22, borderRadius: 4, fontSize: 12, background: result[letter][0], color: result[letter][1] }}>{letter}</b>\r
  ))}</span> },\r
];\r
const style = themeVariables({ background: '#12432a', foreground: '#f0f9ee', headerBackground: '#0b3120', headerForeground: '#b8d8c0', border: '#1f5a3a',\r
  accent: '#b9f36b', hover: '#ffffff12', fontFamily: '"Arial Narrow", "Roboto Condensed", Arial, sans-serif', fontSize: 16, borderRadius: 10 });\r
\r
export default function LeagueTable() {\r
  return <DataGrid rows={rows} columns={columns} getRowId={row => row.team} height={310} rowHeight={44} theme="dark" style={style} ariaLabel="League table" />;\r
}\r
`;export{e as default};
