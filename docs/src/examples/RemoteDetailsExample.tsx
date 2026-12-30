import { useEffect, useRef, useState } from 'react';
import { DataGrid, RemoteDataGrid, RemoteDetail, type GridColumn } from '@tablio/react';
import { createBlockDatasource, createDetailLoader, type BlockDatasource, type DetailLoader } from '@tablio/react/datasource';
import '@tablio/react/style.css';
import { money, wait } from './data';

type Order = { id: number; customer: string; total: number };
type Line = { id: number; product: string; quantity: number; price: number };
const getRowId = (row: { id: number }) => row.id;
const columns: GridColumn<Order>[] = [
  { id: 'id', header: 'Order', width: 200, format: value => `#${value}` },
  { id: 'customer', header: 'Customer', width: 240 },
  { id: 'total', header: 'Total', width: 150, format: money },
];
const lineColumns: GridColumn<Line>[] = [
  { id: 'product', header: 'Product', width: 220 }, { id: 'quantity', header: 'Quantity', width: 120 }, { id: 'price', header: 'Price', width: 120, format: money },
];
const customers = ['Harbor Books', 'Copper Kettle', 'Lumen Studio', 'Pine & Co'];
const linesOf = (order: Order) => Array.from({ length: 2 + order.id % 4 }, (_, index): Line => ({ id: index, product: `Item ${order.id * 3 + index}`, quantity: 1 + (order.id + index) % 5, price: 12 + (order.id * 7 + index * 5) % 60 }));

export default function RemoteDetailsExample() {
  const [demo, setDemo] = useState<{ orders: BlockDatasource<Order>; lines: DetailLoader<Order, Line[]> } | null>(null);
  const [requests, setRequests] = useState(0), [fail, setFail] = useState(false);
  const failNow = useRef(fail);
  failNow.current = fail;
  useEffect(() => {
    const orders = createBlockDatasource<Order>({
      blockSize: 100, getRowId,
      load: async ({ startRow, endRow, signal }) => {
        await wait(250, signal);
        return { rowCount: 100000, rows: Array.from({ length: Math.min(endRow, 100000) - startRow }, (_, index) => {
          const id = startRow + index + 1;
          return { id, customer: customers[id % 4], total: linesOf({ id, customer: '', total: 0 }).reduce((sum, line) => sum + line.quantity * line.price, 0) };
        }) };
      },
    });
    const lines = createDetailLoader<Order, Line[]>({
      load: async ({ row, signal }) => {
        await wait(600, signal);
        if (failNow.current) throw new Error('The order lines could not be loaded.');
        setRequests(previous => previous + 1);
        return linesOf(row);
      },
    });
    setDemo({ orders, lines });
    return () => { orders.dispose(); lines.dispose(); };
  }, []);

  return <>
    <div className="demo-controls">
      <label><input type="checkbox" checked={fail} onChange={event => setFail(event.target.checked)} /> Let details fail</label>
      <span className="push-right" role="status">Requests for order lines: {requests}</span>
    </div>
    {demo ? <RemoteDataGrid datasource={demo.orders} columns={columns} getRowId={getRowId} height={520} showToolbar detailRowHeight={240} ariaLabel="Orders"
      renderDetailPanel={({ row, rowId }) => <RemoteDetail loader={demo.lines} id={rowId} row={row}>
        {({ data }) => <DataGrid rows={data} columns={lineColumns} getRowId={getRowId} height={220} density="compact" ariaLabel={`Lines of order ${rowId}`} />}
      </RemoteDetail>} />
      : <p role="status">Preparing datasource…</p>}
  </>;
}
