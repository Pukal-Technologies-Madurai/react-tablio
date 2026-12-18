import { useCallback, useMemo, useRef, useState } from 'react';
import { DataGrid, type GridApi, type GridColumn } from '@tablio/react';
import '@tablio/react/style.css';

type Trade = { id: number; symbol: string; side: 'Buy' | 'Sell'; quantity: number; price: number; note: string };
const symbols = ['ACME', 'GLOBX', 'INITECH', 'UMBRL', 'WAYNE', 'STARK', 'TYRELL', 'CYBER'];

// A compact generator: one small object per row, built in a plain loop.
function makeTrades(count: number): Trade[] {
  const rows = new Array<Trade>(count);
  for (let id = 0; id < count; id++) {
    rows[id] = {
      id: id + 1, symbol: symbols[id % symbols.length], side: id % 3 ? 'Buy' : 'Sell',
      quantity: ((id * 7919) % 5000) + 1, price: ((id * 104729) % 100000) / 100,
      note: id % 25 === 0 ? 'Flagged for review: large order outside normal trading hours.' : '',
    };
  }
  return rows;
}
const columns: GridColumn<Trade>[] = [
  { id: 'id', header: 'Trade #', width: 110, pinned: 'left' },
  { id: 'symbol', header: 'Symbol', width: 110 },
  { id: 'side', header: 'Side', width: 90 },
  { id: 'quantity', header: 'Quantity', width: 120, format: value => Number(value).toLocaleString() },
  { id: 'price', header: 'Price', width: 110, format: value => `$${Number(value).toFixed(2)}` },
  { id: 'note', header: 'Note', width: 420,
    render: ({ value }) => value ? <span style={{ whiteSpace: 'normal', lineHeight: 1.35 }}>{value}</span> : null },
];
const getRowId = (row: Trade) => row.id;
// Rows with a note get a taller row. Define it outside the component so it stays stable.
const getRowHeight = ({ row }: { row: Trade }) => row.note ? 64 : undefined;

export default function MillionRowsExample() {
  const [count, setCount] = useState(1_000_000);
  const [tallNotes, setTallNotes] = useState(true);
  const { rows, buildMs } = useMemo(() => {
    const start = performance.now();
    const rows = makeTrades(count);
    return { rows, buildMs: Math.round(performance.now() - start) };
  }, [count]);
  const apiRef = useRef<GridApi | null>(null);
  const jumpToEnd = useCallback(() => apiRef.current?.scrollToRow(count - 1), [count]);
  return <>
    <div className="demo-controls">
      <label>Dataset size<select value={count} onChange={event => setCount(Number(event.target.value))}>
        <option value={100000}>100,000 rows</option><option value={500000}>500,000 rows</option><option value={1000000}>1,000,000 rows</option>
      </select></label>
      <label className="checkbox-label"><input type="checkbox" checked={tallNotes} onChange={event => setTallNotes(event.target.checked)} />Taller rows for notes</label>
      <span>Data generated in {buildMs} ms.</span>
      <button className="button subtle push-right" onClick={() => apiRef.current?.scrollToRow(0)}>First row</button>
      <button className="button subtle" onClick={jumpToEnd}>Last row</button>
    </div>
    <DataGrid rows={rows} columns={columns} getRowId={getRowId} apiRef={apiRef} ariaLabel="One million trades"
      height={520} getRowHeight={tallNotes ? getRowHeight : undefined} showToolbar showQuickFilter />
  </>;
}
