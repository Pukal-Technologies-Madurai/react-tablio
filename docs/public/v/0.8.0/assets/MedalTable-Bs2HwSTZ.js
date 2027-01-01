const e=`import { DataGrid, type GridColumn } from '@tablio/react';\r
import { themeVariables } from '@tablio/react/themes';\r
import '@tablio/react/style.css';\r
\r
type Nation = { code: string; nation: string; gold: number; silver: number; bronze: number };\r
const rows: Nation[] = [\r
  { code: 'NOR', nation: 'Norway', gold: 14, silver: 9, bronze: 11 },\r
  { code: 'JPN', nation: 'Japan', gold: 11, silver: 12, bronze: 6 },\r
  { code: 'KEN', nation: 'Kenya', gold: 9, silver: 5, bronze: 8 },\r
  { code: 'BRA', nation: 'Brazil', gold: 6, silver: 10, bronze: 9 },\r
  { code: 'IND', nation: 'India', gold: 6, silver: 7, bronze: 12 },\r
];\r
const metals = { gold: '#e2b007', silver: '#9fabb8', bronze: '#c07a45' };\r
type Metal = keyof typeof metals;\r
const total = (row: Nation) => row.gold + row.silver + row.bronze;\r
const metal = (id: Metal, header: string): GridColumn<Nation> => ({ id, header, width: 104, render: ({ value }) => (\r
  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><i style={{ width: 13, height: 13, borderRadius: '50%', background: metals[id] }} />{value}</span>\r
) });\r
const columns: GridColumn<Nation>[] = [\r
  { id: 'nation', header: 'Nation', width: 122, render: ({ row }) => <span><strong>{row.code}</strong> {row.nation}</span> },\r
  metal('gold', 'Gold'), metal('silver', 'Silver'), metal('bronze', 'Bronze'),\r
  { id: 'total', header: 'Total', width: 134, valueGetter: total, render: ({ row, value }) => <span style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%' }}>\r
    <strong style={{ width: 20 }}>{value}</strong>\r
    <span style={{ display: 'flex', width: \`\${value * 1.9}%\`, height: 10, borderRadius: 5, overflow: 'hidden' }}>{(Object.keys(metals) as Metal[]).map(key => <i key={key} style={{ flex: row[key], background: metals[key] }} />)}</span>\r
  </span> },\r
];\r
const style = themeVariables({ background: '#ffffff', foreground: '#10243f', headerBackground: '#dff1ff', headerForeground: '#0b4a7d', border: '#dcebf6',\r
  accent: '#0b6bb8', hover: '#0b6bb80d', fontFamily: '"Trebuchet MS", system-ui, sans-serif', fontSize: 14, borderRadius: 16, cellPadding: 14 });\r
\r
export default function MedalTable() {\r
  return <DataGrid rows={rows} columns={columns} getRowId={row => row.code} height={266} rowHeight={44} style={style} ariaLabel="Medal table" />;\r
}\r
`;export{e as default};
