import { useEffect, useState } from 'react';
import { RemoteDataGrid, type GridColumn } from '@tablio/react';
import { createTreeDatasource, type LevelDatasource } from '@tablio/react/datasource';
import '@tablio/react/style.css';
import { wait } from './data';

type Place = { id: string; name: string; kind: 'Region' | 'Warehouse' | 'Shelf'; items: number; children: number };

const names = ['North', 'South', 'East', 'West'];
// The "server": 4 regions, 25 warehouses in each, 5,000 shelves in each warehouse.
function childrenOf(parent: Place | undefined, startRow: number, endRow: number): { rows: Place[]; rowCount: number } {
  const rowCount = parent?.children ?? names.length;
  const rows = Array.from({ length: Math.min(endRow, rowCount) - startRow }, (_, offset): Place => {
    const index = startRow + offset;
    if (!parent) return { id: names[index], name: names[index], kind: 'Region', items: 2_500_000, children: 25 };
    if (parent.kind === 'Region') return { id: `${parent.id}-${index + 1}`, name: `${parent.name} ${index + 1}`, kind: 'Warehouse', items: 100_000, children: 5000 };
    return { id: `${parent.id}-${index + 1}`, name: `Shelf ${index + 1}`, kind: 'Shelf', items: 5 + (index * 7) % 31, children: 0 };
  });
  return { rows, rowCount };
}

const columns: GridColumn<Place>[] = [
  { id: 'name', header: 'Location', width: 300 },
  { id: 'kind', header: 'Kind', width: 150 },
  { id: 'items', header: 'Items', width: 150, format: value => Number(value).toLocaleString('en-US') },
];
const getRowId = (row: Place) => row.id;

export default function RemoteTreeExample() {
  const [source, setSource] = useState<LevelDatasource<Place> | null>(null);
  const [requests, setRequests] = useState(0);
  useEffect(() => {
    let active = true;
    const datasource = createTreeDatasource<Place>({
      getRowId, hasChildren: row => row.children > 0, expandedIds: ['North'],
      load: async ({ parent, startRow, endRow, signal }) => {
        await wait(400, signal);
        if (active) setRequests(previous => previous + 1);
        return childrenOf(parent, startRow, endRow);
      },
    });
    setSource(datasource);
    return () => { active = false; datasource.dispose(); };
  }, []);

  return <>
    <div className="demo-controls">
      <span className="label-chip">Simulated API</span><span>500,000 shelves · 100 rows per request</span>
      <span className="push-right" role="status">{requests} requests</span>
      <button className="button subtle" onClick={() => source?.setExpandedIds([])}>Close all</button>
      <button className="button subtle" onClick={() => source?.refresh()}>Refresh</button>
    </div>
    {source ? <RemoteDataGrid datasource={source} columns={columns} getRowId={getRowId} height={480} showToolbar ariaLabel="Remote locations" />
      : <p role="status">Preparing datasource…</p>}
  </>;
}
