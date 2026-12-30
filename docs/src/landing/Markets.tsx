import { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { DataGrid, type GridColumn } from '@tablio/react';
import { Sparkline } from '@tablio/react/charts';
import { reducedMotion, useInView } from '../hooks';
import { useGridLook } from './look';

type Quote = { symbol: string; company: string; price: number; previous: number; history: number[] };
const start: Quote[] = [
  ['ALDR', 'Alder Systems', 212.4], ['BRNE', 'Brine Energy', 48.15], ['CMBR', 'Cumbria Rail', 97.02], ['DVLA', 'Dovela Homes', 31.88],
  ['ESTU', 'Estuary Foods', 154.7], ['FNCH', 'Finch Air', 66.31], ['GRNT', 'Granite Bank', 120.94],
].map(([symbol, company, price], row) => {
  const history = Array.from({ length: 16 }, (_, index) => Number(price) * (1 + Math.sin(index * .7 + row * 2) * .012));
  return { symbol: String(symbol), company: String(company), price: Number(price), previous: Number(price), history };
});
/** Moves a few prices at random, as a feed would. */
const tick = (rows: Quote[]) => rows.map(row => {
  if (Math.random() > .45) return row;
  const price = Math.max(1, row.price * (1 + (Math.random() - .5) * .014));
  return { ...row, price, previous: row.price, history: [...row.history.slice(1), price] };
});
const direction = (row: Quote) => row.price > row.previous ? 'up' : row.price < row.previous ? 'down' : 'flat';
const columns: GridColumn<Quote>[] = [
  { id: 'symbol', header: 'Symbol', width: 108, render: ({ value }) => <strong>{value}</strong> },
  { id: 'company', header: 'Company', width: 150 },
  { id: 'price', header: 'Price', width: 116, render: ({ row }) => <span key={row.price} className={`tick tick-${direction(row)}`}>{row.price.toFixed(2)}{direction(row) !== 'flat' && <span aria-hidden="true">{direction(row) === 'up' ? ' ▲' : ' ▼'}</span>}</span> },
  { id: 'history', header: 'Trend', width: 140, sortable: false, render: ({ row }) => <Sparkline values={row.history} width={112} height={26} color="var(--accent)" label={`${row.company} trend`} /> },
];

export default function Markets() {
  const [ref, inView] = useInView<HTMLDivElement>();
  const [rows, setRows] = useState(start);
  const [playing, setPlaying] = useState(() => !reducedMotion());
  useEffect(() => {
    if (!inView || !playing) return;
    const timer = setInterval(() => setRows(tick), 900);
    return () => clearInterval(timer);
  }, [inView, playing]);
  return <div ref={ref} className="live">
    <DataGrid rows={rows} columns={columns} getRowId={row => row.symbol} height={354} rowHeight={44} ariaLabel="Live prices" {...useGridLook()} />
    <div className="live-bar"><button className="button secondary" onClick={() => setPlaying(value => !value)}>{playing ? <Pause size={15} /> : <Play size={15} />}{playing ? 'Pause prices' : 'Start prices'}</button><span>Made-up companies, made-up prices.</span></div>
  </div>;
}
