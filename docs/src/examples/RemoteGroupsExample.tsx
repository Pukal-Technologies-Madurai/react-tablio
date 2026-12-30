import { useEffect, useState } from 'react';
import { RemoteDataGrid } from '@tablio/react';
import { createGroupDatasource, type GroupDatasource } from '@tablio/react/datasource';
import '@tablio/react/style.css';
import { getRowId, makeEmployees, wait, type Employee } from './data';
import { columns } from './columns';

const choices = { 'Department, then status': ['department', 'status'], 'Status only': ['status'], 'No groups': [] };
const average = (rows: Employee[]) => Math.round(rows.reduce((sum, row) => sum + row.salary, 0) / rows.length);

export default function RemoteGroupsExample() {
  const [source, setSource] = useState<GroupDatasource<Employee> | null>(null);
  const [choice, setChoice] = useState<keyof typeof choices>('Department, then status');
  const [last, setLast] = useState('');
  useEffect(() => {
    const serverRows = makeEmployees(20000);
    const datasource = createGroupDatasource<Employee>({
      getRowId, groupBy: choices['Department, then status'],
      // On a real server this is one GROUP BY query, or one page of rows for an open group.
      load: async ({ groupBy, groupKeys, startRow, endRow, signal }) => {
        await wait(400, signal);
        setLast(groupKeys.length ? groupKeys.join(' › ') : 'all employees');
        const inside = serverRows.filter(row => groupKeys.every((key, index) => row[groupBy[index] as keyof Employee] === key));
        if (groupKeys.length === groupBy.length) return { rows: inside.slice(startRow, endRow), rowCount: inside.length };
        const members = new Map<unknown, Employee[]>(), column = groupBy[groupKeys.length] as keyof Employee;
        for (const row of inside) members.set(row[column], []);
        for (const row of inside) members.get(row[column])!.push(row);
        const groups = [...members].map(([key, rows]) => ({ key, rowCount: rows.length, aggregates: { salary: average(rows) } }));
        return { groups: groups.slice(startRow, endRow), rowCount: groups.length };
      },
    });
    setSource(datasource);
    return () => datasource.dispose();
  }, []);

  return <>
    <div className="demo-controls">
      <label>Group by <select value={choice} onChange={event => { const next = event.target.value as keyof typeof choices; setChoice(next); source?.setGroupBy(choices[next]); }}>
        {Object.keys(choices).map(name => <option key={name}>{name}</option>)}
      </select></label>
      <span className="push-right" role="status">Last request: {last || 'none yet'}</span>
    </div>
    {source ? <RemoteDataGrid datasource={source} columns={columns} getRowId={getRowId} height={480} rowHeight={52} showToolbar ariaLabel="Employees grouped by the server" />
      : <p role="status">Preparing datasource…</p>}
  </>;
}
