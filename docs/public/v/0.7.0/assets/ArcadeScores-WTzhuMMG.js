const r=`import { DataGrid, type GridColumn } from '@tablio/react';\r
import { themeVariables } from '@tablio/react/themes';\r
import '@tablio/react/style.css';\r
\r
type Score = { rank: string; player: string; score: number; stage: number };\r
const rows: Score[] = [\r
  { rank: '1ST', player: 'ZED', score: 984200, stage: 32 }, { rank: '2ND', player: 'MIA', score: 871650, stage: 29 },\r
  { rank: '3RD', player: 'AXL', score: 860010, stage: 28 }, { rank: '4TH', player: 'KIT', score: 702300, stage: 24 },\r
  { rank: '5TH', player: 'BO.', score: 655480, stage: 21 }, { rank: '6TH', player: 'RAY', score: 512900, stage: 18 },\r
];\r
const inks = ['#ff6b6b', '#ffb347', '#ffe66d', '#7dff8a', '#6be5ff', '#ff9df5'];\r
const ink = (row: Score) => ({ color: inks[rows.indexOf(row)], textShadow: '0 0 9px currentColor' });\r
const columns: GridColumn<Score>[] = [\r
  { id: 'rank', header: 'RANK', width: 90, sortable: false, render: ({ row, value }) => <b style={ink(row)}>{value}</b> },\r
  { id: 'player', header: 'NAME', width: 110, render: ({ row, value }) => <b style={{ ...ink(row), letterSpacing: '.25em' }}>{value}</b> },\r
  { id: 'score', header: 'SCORE', width: 140, render: ({ row, value }) => <b style={ink(row)}>{String(value).padStart(8, '0')}</b> },\r
  { id: 'stage', header: 'STAGE', width: 90, render: ({ row, value }) => <b style={ink(row)}>{value}</b> },\r
];\r
const style = { ...themeVariables({ background: '#07070b', foreground: '#ffffff', headerBackground: '#07070b', headerForeground: '#ff6b6b', border: 'transparent',\r
  accent: '#ffe66d', hover: '#ffffff1f', fontFamily: '"Courier New", ui-monospace, monospace', fontSize: 18, borderRadius: 12 }),\r
  // Scan lines, like an old cabinet screen.\r
  backgroundImage: 'repeating-linear-gradient(0deg, #ffffff0d 0 1px, transparent 1px 4px)' };\r
\r
export default function ArcadeScores() {\r
  return <DataGrid rows={rows} columns={columns} getRowId={row => row.rank} height={296} rowHeight={42} theme="dark" style={style} ariaLabel="High scores" />;\r
}\r
`;export{r as default};
