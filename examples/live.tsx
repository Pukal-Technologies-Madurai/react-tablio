import {useEffect, useMemo, useState} from 'react';
import {RemoteDataGrid, RemoteDetail, RemotePivotGrid, useRemoteEditing, type GridColumn} from '@tablio/react';
import {createBlockDatasource, createDetailLoader, createGroupDatasource, createPivotDatasource, createTreeDatasource, type LoadedGroupLevel, type LoadedPivot} from '@tablio/react/datasource';
import {connectLiveUpdates, type LiveStatus} from '@tablio/react/live';
import '@tablio/react/style.css';

type Order = {id: number; customer: string; region: string; amount: number; version: number};
type Line = {sku: string; quantity: number};
const columns: GridColumn<Order>[] = [
  {id: 'customer', header: 'Customer', width: 240},
  {id: 'amount', header: 'Amount', width: 140, editable: true, editor: 'number'},
];
const getRowId = (row: Order) => row.id;
async function call<R>(path: string, body: unknown, signal?: AbortSignal): Promise<R> {
  const response = await fetch(path, {method: 'POST', signal, headers: {'content-type': 'application/json'}, body: JSON.stringify(body)});
  if (!response.ok) throw new Error(`Request failed: ${response.status}`);
  return response.json();
}

const orders = createBlockDatasource<Order>({getRowId, getRowVersion: row => row.version, prefetchBlocks: 1, maxAge: 60_000,
  load: ({signal, ...request}) => call('/api/orders', request, signal)});
const details = createDetailLoader<Order, Line[]>({load: ({id, signal}) => call(`/api/orders/${id}/lines`, {}, signal)});
const groups = createGroupDatasource<Order>({getRowId, groupBy: ['region'],
  load: ({signal, ...request}) => call<LoadedGroupLevel<Order>>('/api/orders/groups', request, signal)});
const tree = createTreeDatasource<Order>({getRowId, hasChildren: row => row.amount > 0,
  load: ({signal, parentId, startRow, endRow}) => call('/api/orders/children', {parentId, startRow, endRow}, signal)});
const pivot = createPivotDatasource({rowGroupBy: ['region'], pivotBy: ['customer'], values: [{columnId: 'amount'}],
  load: ({signal, ...request}) => call<LoadedPivot>('/api/orders/pivot', request, signal)});

export function LiveOrders() {
  const [status, setStatus] = useState<LiveStatus>('connecting');
  useEffect(() => {
    const live = connectLiveUpdates<Order>({url: 'wss://example.com/orders', target: orders, getRowId, onStatus: setStatus});
    return () => live.close();
  }, []);
  const editing = useRemoteEditing(orders, {columns, save: changes => call<Order[]>('/api/orders/save', changes)});
  const names = useMemo(() => [{id: 'region', header: 'Region'}], []);
  return <>
    <p role="status">{status}{editing.failures.length > 0 && <button onClick={() => editing.retry()}>Try again</button>}</p>
    <RemoteDataGrid datasource={orders} columns={columns} getRowId={getRowId} onCellEdit={editing.onCellEdit} onPasteCells={editing.onPasteCells} getCellFormat={editing.getCellFormat}
      renderDetailPanel={({row, rowId}) => <RemoteDetail loader={details} id={rowId} row={row}>{({data}) => <ul>{data.map(line => <li key={line.sku}>{line.sku}: {line.quantity}</li>)}</ul>}</RemoteDetail>} />
    <RemoteDataGrid datasource={groups} columns={columns} getRowId={getRowId} />
    <RemoteDataGrid datasource={tree} columns={columns} getRowId={getRowId} />
    <RemotePivotGrid datasource={pivot} columns={names} getColumn={column => ({header: String(column.pivotValues[0])})} />
  </>;
}
