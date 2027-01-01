const e=`import { DataGrid, type GridColumn } from '@tablio/react';\r
import { themeVariables } from '@tablio/react/themes';\r
import '@tablio/react/style.css';\r
\r
type Deal = { id: number; account: string; stage: 'Won' | 'Proposal' | 'Call'; value: number; chance: number };\r
const rows: Deal[] = [\r
  { id: 1, account: 'Foxglove Studio', stage: 'Won', value: 48000, chance: 100 }, { id: 2, account: 'Lumen Dental', stage: 'Proposal', value: 21500, chance: 65 },\r
  { id: 3, account: 'Pine & Post', stage: 'Proposal', value: 17200, chance: 50 }, { id: 4, account: 'Riverside Gym', stage: 'Call', value: 9800, chance: 20 },\r
  { id: 5, account: 'Copper Kettle', stage: 'Call', value: 6400, chance: 15 },\r
];\r
const columns: GridColumn<Deal>[] = [\r
  { id: 'account', header: 'Account', width: 160, render: ({ value }) => <strong>{value}</strong> },\r
  { id: 'stage', header: 'Stage', width: 110, render: ({ value }) => <span style={{ padding: '4px 11px', borderRadius: 14, background: '#ffffff8c', border: '1px solid #ffffffb3' }}>{value}</span> },\r
  { id: 'value', header: 'Value', width: 100, format: value => \`$\${Number(value).toLocaleString('en-US')}\` },\r
  { id: 'chance', header: 'Chance', width: 140, render: ({ value }) => <span style={{ display: 'flex', alignItems: 'center', gap: 9, width: '100%' }}>\r
    <span style={{ flex: 1, height: 8, borderRadius: 4, background: '#ffffff80' }}><i style={{ display: 'block', width: \`\${value}%\`, height: '100%', borderRadius: 4, background: '#0a5c4d' }} /></span>{value}%</span> },\r
];\r
// Translucent colors let the backdrop show; the blur keeps the text readable.\r
const glass = { ...themeVariables({ background: '#ffffff73', foreground: '#0b2a26', headerBackground: '#ffffff59', border: '#ffffff80', accent: '#0a5c4d',\r
  hover: '#ffffff66', fontSize: 14, borderRadius: 18, cellPadding: 16 }), backdropFilter: 'blur(18px) saturate(1.5)', boxShadow: '0 16px 40px #0b2a2633, inset 0 1px 0 #ffffffcc' };\r
const backdrop = { padding: 22, borderRadius: 18, background: 'radial-gradient(circle at 12% 18%, #ffd27a 0 16%, transparent 42%), radial-gradient(circle at 86% 78%, #38c9b0 0 20%, transparent 50%), linear-gradient(120deg, #ff9d7a, #8fd6ff)' };\r
\r
export default function GlassPipeline() {\r
  return <div style={backdrop}><DataGrid rows={rows} columns={columns} getRowId={row => row.id} height={266} rowHeight={44} theme="minimal" style={glass} ariaLabel="Sales pipeline" /></div>;\r
}\r
`;export{e as default};
