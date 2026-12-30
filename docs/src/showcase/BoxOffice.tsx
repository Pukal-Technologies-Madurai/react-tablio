import { DataGrid, type GridColumn } from '@tablio/react';
import { themeVariables } from '@tablio/react/themes';
import '@tablio/react/style.css';

type Film = { rank: number; title: string; genre: string; weekend: number; change: number; weeks: number };
const rows: Film[] = [
  { rank: 1, title: 'The Salt Lighthouse', genre: 'Drama', weekend: 38.4, change: 0, weeks: 1 },
  { rank: 2, title: 'Orbit of Two', genre: 'Science fiction', weekend: 27.9, change: -31, weeks: 3 },
  { rank: 3, title: 'Paper Tigers Dance', genre: 'Animation', weekend: 19.2, change: 8, weeks: 5 },
  { rank: 4, title: 'Midnight on Platform 9', genre: 'Thriller', weekend: 11.6, change: -44, weeks: 2 },
  { rank: 5, title: 'A Very Loud Library', genre: 'Comedy', weekend: 7.3, change: -18, weeks: 6 },
];
const columns: GridColumn<Film>[] = [
  { id: 'rank', header: 'No.', width: 70, sortable: false, render: ({ value }) => <span style={{ fontSize: 28, color: '#f3c969' }}>{value}</span> },
  { id: 'title', header: 'Film', width: 230, render: ({ row }) => <span style={{ lineHeight: 1.35 }}><strong style={{ fontSize: 16 }}>{row.title}</strong><br /><span style={{ color: '#e5b9ae', fontSize: 13 }}>{row.genre}</span></span> },
  { id: 'weekend', header: 'Weekend', width: 170, render: ({ value }) => <span style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%' }}>
    <span style={{ width: 54 }}>${value}M</span><i style={{ height: 8, width: `${value * 1.4}%`, background: '#f3c969', borderRadius: 4 }} /></span> },
  { id: 'change', header: 'Change', width: 95, render: ({ value }) => value === 0 ? <strong style={{ color: '#f3c969' }}>New</strong> : <span>{value > 0 ? '▲' : '▼'} {Math.abs(value)}%</span> },
  { id: 'weeks', header: 'Weeks', width: 80 },
];
const style = themeVariables({ background: '#3a0c12', foreground: '#fff3e6', headerBackground: '#26070b', headerForeground: '#f3c969', border: '#5a1a21',
  accent: '#f3c969', hover: '#f3c96914', fontFamily: 'Rockwell, "Roboto Slab", Georgia, serif', fontSize: 14, borderRadius: 4, cellPadding: 14 });

export default function BoxOffice() {
  return <DataGrid rows={rows} columns={columns} getRowId={row => row.rank} height={374} rowHeight={62} theme="dark" style={style} ariaLabel="Box office" />;
}
