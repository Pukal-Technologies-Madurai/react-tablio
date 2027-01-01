const e=`import { DataGrid, type GridColumn } from '@tablio/react';\r
import { themeVariables } from '@tablio/react/themes';\r
import '@tablio/react/style.css';\r
\r
type Dish = { id: number; name: string; note: string; tags: string; price: number };\r
const rows: Dish[] = [\r
  { id: 1, name: 'Cardamom bun', note: 'Baked at six this morning', tags: 'Vegetarian', price: 3.8 },\r
  { id: 2, name: 'Tomato toast', note: 'Sourdough, basil, good oil', tags: 'Vegan', price: 7.5 },\r
  { id: 3, name: 'Shakshuka', note: 'Two eggs, feta, warm bread', tags: 'Vegetarian', price: 11 },\r
  { id: 4, name: 'Filter coffee', note: 'Refills on the house', tags: 'Vegan', price: 3.2 },\r
];\r
const columns: GridColumn<Dish>[] = [\r
  { id: 'name', header: 'From the kitchen', width: 260, render: ({ row }) => <span style={{ lineHeight: 1.4 }}><strong style={{ fontSize: 18 }}>{row.name}</strong><br /><em style={{ fontSize: 14 }}>{row.note}</em></span> },\r
  { id: 'tags', header: 'Good for', width: 120 },\r
  { id: 'price', header: 'Price', width: 90, render: ({ value }) => <strong style={{ fontSize: 18 }}>{value.toFixed(2)}</strong> },\r
];\r
const style = { ...themeVariables({ background: '#ffd9c7', foreground: '#4a1c2c', headerBackground: '#ffd9c7', headerForeground: '#8c2f45', border: '#eeb6a2',\r
  accent: '#8c2f45', hover: '#ffffff59', fontFamily: '"Gill Sans", "Gill Sans MT", Candara, sans-serif', fontSize: 15, borderRadius: 20, cellPadding: 20 }), borderColor: 'transparent' };\r
\r
export default function CafeMenu() {\r
  return <DataGrid rows={rows} columns={columns} getRowId={row => row.id} height={322} rowHeight={64} theme="minimal" style={style} ariaLabel="Café menu" />;\r
}\r
`;export{e as default};
