import { DataGrid, type GridColumn } from '@tablio/react';
import { themeVariables } from '@tablio/react/themes';
import '@tablio/react/style.css';

type Dish = { id: number; name: string; note: string; tags: string; price: number };
const rows: Dish[] = [
  { id: 1, name: 'Cardamom bun', note: 'Baked at six this morning', tags: 'Vegetarian', price: 3.8 },
  { id: 2, name: 'Tomato toast', note: 'Sourdough, basil, good oil', tags: 'Vegan', price: 7.5 },
  { id: 3, name: 'Shakshuka', note: 'Two eggs, feta, warm bread', tags: 'Vegetarian', price: 11 },
  { id: 4, name: 'Filter coffee', note: 'Refills on the house', tags: 'Vegan', price: 3.2 },
];
const columns: GridColumn<Dish>[] = [
  { id: 'name', header: 'From the kitchen', width: 260, render: ({ row }) => <span style={{ lineHeight: 1.4 }}><strong style={{ fontSize: 18 }}>{row.name}</strong><br /><em style={{ fontSize: 14 }}>{row.note}</em></span> },
  { id: 'tags', header: 'Good for', width: 120 },
  { id: 'price', header: 'Price', width: 90, render: ({ value }) => <strong style={{ fontSize: 18 }}>{value.toFixed(2)}</strong> },
];
const style = { ...themeVariables({ background: '#ffd9c7', foreground: '#4a1c2c', headerBackground: '#ffd9c7', headerForeground: '#8c2f45', border: '#eeb6a2',
  accent: '#8c2f45', hover: '#ffffff59', fontFamily: '"Gill Sans", "Gill Sans MT", Candara, sans-serif', fontSize: 15, borderRadius: 20, cellPadding: 20 }), borderColor: 'transparent' };

export default function CafeMenu() {
  return <DataGrid rows={rows} columns={columns} getRowId={row => row.id} height={322} rowHeight={64} theme="minimal" style={style} ariaLabel="Café menu" />;
}
