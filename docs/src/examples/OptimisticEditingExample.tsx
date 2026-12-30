import { useEffect, useRef, useState } from 'react';
import { RemoteDataGrid, useRemoteEditing, type GridColumn } from '@tablio/react';
import { createBlockDatasource, type BlockDatasource } from '@tablio/react/datasource';
import '@tablio/react/style.css';
import { wait } from './data';

type Product = { id: number; name: string; price: number; stock: number };
const getRowId = (row: Product) => row.id;
const columns: GridColumn<Product>[] = [
  { id: 'name', header: 'Product', width: 240, editable: true, validate: value => String(value).trim() ? null : 'Enter a name' },
  { id: 'price', header: 'Price', width: 150, editable: true, editor: 'number', format: value => Number(value).toFixed(2), validate: value => Number(value) > 0 ? null : 'Must be above zero' },
  { id: 'stock', header: 'Stock', width: 150, editable: true, editor: 'number' },
];

function Products({ source, server }: { source: BlockDatasource<Product>; server: Product[] }) {
  const [refuse, setRefuse] = useState(false);
  const refuseNow = useRef(refuse);
  refuseNow.current = refuse;
  const { failures, saving, retry, dismiss, ...editing } = useRemoteEditing(source, {
    columns,
    save: async changes => {
      await wait(900);
      if (refuseNow.current) throw new Error('The server refused the change');
      for (const { id, columnId, value } of changes) server[Number(id) - 1] = { ...server[Number(id) - 1], [columnId]: value };
      return changes.map(change => server[Number(change.id) - 1]); // the saved rows
    },
  });
  return <>
    <div className="demo-controls">
      <label><input type="checkbox" checked={refuse} onChange={event => setRefuse(event.target.checked)} /> Let saving fail</label>
      <span className="push-right" role="status">{saving ? 'Saving…' : failures.length ? `${failures.length} not saved` : 'Everything is saved'}</span>
      <button className="button subtle" disabled={!failures.length} onClick={() => retry()}>Try again</button>
      <button className="button subtle" disabled={!failures.length} onClick={dismiss}>Dismiss</button>
    </div>
    <RemoteDataGrid datasource={source} columns={columns} getRowId={getRowId} height={440} cellSelection ariaLabel="Products"
      onCellEdit={editing.onCellEdit} onPasteCells={editing.onPasteCells} getCellFormat={editing.getCellFormat} />
  </>;
}

export default function OptimisticEditingExample() {
  const [demo, setDemo] = useState<{ source: BlockDatasource<Product>; server: Product[] } | null>(null);
  useEffect(() => {
    const server = Array.from({ length: 1000 }, (_, index): Product => ({ id: index + 1, name: `Product ${index + 1}`, price: 5 + (index * 13) % 90, stock: (index * 29) % 400 }));
    const source = createBlockDatasource<Product>({
      getRowId, blockSize: 100,
      load: async ({ startRow, endRow, signal }) => { await wait(250, signal); return { rows: server.slice(startRow, endRow), rowCount: server.length }; },
    });
    setDemo({ source, server });
    return () => source.dispose();
  }, []);
  return demo ? <Products {...demo} /> : <p role="status">Preparing datasource…</p>;
}
