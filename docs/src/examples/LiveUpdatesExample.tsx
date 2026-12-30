import { useEffect, useRef, useState } from 'react';
import { RemoteDataGrid, type GridColumn } from '@tablio/react';
import { createBlockDatasource, type BlockDatasource } from '@tablio/react/datasource';
import { connectLiveUpdates, type LiveSocket, type LiveStatus } from '@tablio/react/live';
import '@tablio/react/style.css';
import { wait } from './data';

type Quote = { id: number; symbol: string; price: number; change: number; version: number };
const getRowId = (row: Quote) => row.id;
const columns: GridColumn<Quote>[] = [
  { id: 'symbol', header: 'Symbol', width: 160 },
  { id: 'price', header: 'Price', width: 150, format: value => Number(value).toFixed(2) },
  { id: 'change', header: 'Last change', width: 170, render: ({ value }) => <strong>{value > 0 ? '▲' : value < 0 ? '▼' : '•'} {Math.abs(value).toFixed(2)}</strong> },
  { id: 'version', header: 'Updates', width: 130 },
];

/** Plays the server: it changes some quotes and sends a message for each. Use a real WebSocket in your app. */
class DemoSocket implements LiveSocket {
  private listeners = new Map<string, (event: { data?: string }) => void>();
  private timer: ReturnType<typeof setInterval>;
  constructor(quotes: Quote[]) {
    setTimeout(() => this.listeners.get('open')?.({}), 300);
    this.timer = setInterval(() => {
      for (let count = 0; count < 5; count++) {
        const index = Math.floor(Math.random() * 40), change = Math.round((Math.random() - 0.5) * 400) / 100, old = quotes[index];
        quotes[index] = { ...old, price: Math.max(1, old.price + change), change, version: old.version + 1 };
        this.listeners.get('message')?.({ data: JSON.stringify({ update: [quotes[index]] }) });
      }
    }, 250);
  }
  addEventListener(type: string, listener: (event: { data?: string }) => void) { this.listeners.set(type, listener); }
  send() {}
  close() { clearInterval(this.timer); this.listeners.get('close')?.({}); }
}

const labels: Record<LiveStatus, string> = { connecting: 'Connecting…', open: 'Live', reconnecting: 'Connection lost, trying again…', closed: 'Paused' };

export default function LiveUpdatesExample() {
  const [source, setSource] = useState<BlockDatasource<Quote> | null>(null);
  const [status, setStatus] = useState<LiveStatus>('connecting');
  const [running, setRunning] = useState(true);
  const quotes = useRef<Quote[]>([]), socket = useRef<DemoSocket | null>(null);
  useEffect(() => {
    quotes.current = Array.from({ length: 2000 }, (_, index) => ({ id: index, symbol: `TAB${String(index + 1).padStart(4, '0')}`, price: 40 + (index * 37) % 160, change: 0, version: 0 }));
    const datasource = createBlockDatasource<Quote>({
      getRowId, getRowVersion: row => row.version, blockSize: 100, prefetchBlocks: 1,
      load: async ({ startRow, endRow, signal }) => { await wait(200, signal); return { rows: quotes.current.slice(startRow, endRow), rowCount: quotes.current.length }; },
    });
    setSource(datasource);
    return () => datasource.dispose();
  }, []);
  useEffect(() => {
    if (!source || !running) return;
    const live = connectLiveUpdates<Quote>({
      target: source, getRowId, onStatus: setStatus, minDelay: 1500,
      createSocket: () => (socket.current = new DemoSocket(quotes.current)), // or url: 'wss://…'
    });
    return () => live.close();
  }, [source, running]);

  return <>
    <div className="demo-controls">
      <span className="label-chip">Simulated socket</span><span role="status">{labels[status]}</span>
      <button className="button subtle push-right" onClick={() => setRunning(!running)}>{running ? 'Pause' : 'Resume'}</button>
      <button className="button subtle" disabled={status !== 'open'} onClick={() => socket.current?.close()}>Drop the connection</button>
    </div>
    {source ? <RemoteDataGrid datasource={source} columns={columns} getRowId={getRowId} height={480} cellSelection ariaLabel="Live quotes" />
      : <p role="status">Preparing datasource…</p>}
  </>;
}
