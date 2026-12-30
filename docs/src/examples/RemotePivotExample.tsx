import { useEffect, useState } from 'react';
import { RemotePivotGrid, pivotRows, type Aggregation, type PivotColumn } from '@tablio/react';
import { createPivotDatasource, type PivotDatasource } from '@tablio/react/datasource';
import '@tablio/react/style.css';
import { makeEmployees, money, wait } from './data';
import { columns } from './columns';

const getColumn = (column: PivotColumn) => ({ header: String(column.pivotValues[0]), width: 150, format: column.aggregation === 'count' ? undefined : money });

export default function RemotePivotExample() {
  const [source, setSource] = useState<PivotDatasource | null>(null);
  const [across, setAcross] = useState('status');
  const [aggregation, setAggregation] = useState<Aggregation>('avg');
  useEffect(() => {
    const serverRows = makeEmployees(20000);
    const datasource = createPivotDatasource({
      rowGroupBy: ['role'], pivotBy: ['status'], values: [{ columnId: 'salary', aggregation: 'avg' }],
      // pivotRows also runs in Node.js. A database would answer with the same shape.
      load: async ({ pivot, startRow, endRow, signal }) => {
        await wait(500, signal);
        const result = pivotRows(serverRows, columns, pivot);
        return { columns: result.columns, rows: result.rows.slice(startRow, endRow), rowCount: result.rows.length };
      },
    });
    setSource(datasource);
    return () => datasource.dispose();
  }, []);

  return <>
    <div className="demo-controls">
      <label>Across <select value={across} onChange={event => { setAcross(event.target.value); source?.setPivot({ pivotBy: [event.target.value] }); }}>
        <option value="status">Status</option><option value="department">Department</option>
      </select></label>
      <label>Salary <select value={aggregation} onChange={event => { const next = event.target.value as Aggregation; setAggregation(next); source?.setPivot({ values: [{ columnId: 'salary', aggregation: next }] }); }}>
        <option value="avg">Average</option><option value="max">Highest</option><option value="count">Count</option>
      </select></label>
      <span className="push-right">20,000 employees stay on the server</span>
    </div>
    {source ? <RemotePivotGrid datasource={source} columns={columns} getColumn={getColumn} height={480} ariaLabel="Salaries pivoted by the server" />
      : <p role="status">Preparing datasource…</p>}
  </>;
}
