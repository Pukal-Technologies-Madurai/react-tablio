const r=`import { DataGrid, type GridColumn } from '@tablio/react';\r
import { themeVariables } from '@tablio/react/themes';\r
import '@tablio/react/style.css';\r
\r
type Item = { id: number; icon: string; name: string; rarity: keyof typeof rarities; power: number; weight: number };\r
const rarities = { Legendary: '#ffa838', Epic: '#d79bff', Rare: '#6fb7ff', Common: '#cfc7b8' };\r
const rows: Item[] = [\r
  { id: 1, icon: '⚔️', name: 'Duskfang Blade', rarity: 'Legendary', power: 96, weight: 4.2 },\r
  { id: 2, icon: '🛡️', name: 'Tidewarden Shield', rarity: 'Epic', power: 81, weight: 9.5 },\r
  { id: 3, icon: '🏹', name: 'Whisperwood Bow', rarity: 'Rare', power: 67, weight: 2.1 },\r
  { id: 4, icon: '🧪', name: 'Emberroot Tonic', rarity: 'Rare', power: 40, weight: 0.3 },\r
  { id: 5, icon: '🗝️', name: 'Rusted Vault Key', rarity: 'Common', power: 5, weight: 0.1 },\r
];\r
const columns: GridColumn<Item>[] = [\r
  { id: 'name', header: 'Item', width: 210, render: ({ row }) => <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>\r
    <span aria-hidden="true" style={{ display: 'grid', placeItems: 'center', width: 34, height: 34, borderRadius: 6, border: \`1px solid \${rarities[row.rarity]}\`, background: '#120d09' }}>{row.icon}</span>\r
    <strong style={{ color: rarities[row.rarity] }}>{row.name}</strong></span> },\r
  { id: 'rarity', header: 'Rarity', width: 110 },\r
  { id: 'power', header: 'Power', width: 150, render: ({ row, value }) => <span style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%' }}>\r
    <span style={{ width: 22 }}>{value}</span><span style={{ flex: 1, height: 8, background: '#120d09', borderRadius: 2 }}><i style={{ display: 'block', height: '100%', width: \`\${value}%\`, background: rarities[row.rarity], borderRadius: 2 }} /></span></span> },\r
  { id: 'weight', header: 'Weight', width: 90, format: value => \`\${value} kg\` },\r
];\r
const style = themeVariables({ background: '#241a13', foreground: '#f1e4cf', headerBackground: '#36271b', headerForeground: '#e3c48f', border: '#46342a',\r
  accent: '#ffa838', selection: '#4b3318', hover: '#ffa83814', fontFamily: 'Georgia, serif', fontSize: 14, borderRadius: 8 });\r
\r
export default function LootInventory() {\r
  return <DataGrid rows={rows} columns={columns} getRowId={row => row.id} height={326} rowHeight={54} theme="dark" enableRowSelection\r
    initialState={{ selectedIds: [1] }} style={style} ariaLabel="Inventory" />;\r
}\r
`;export{r as default};
