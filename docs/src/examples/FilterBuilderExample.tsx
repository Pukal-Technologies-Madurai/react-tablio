import { useState } from 'react';
import { DataGrid, type FilterExpression, type GridColumn } from '@tablio/react';
import { FilterBuilder } from '@tablio/react/filters';
import '@tablio/react/style.css';
import { employees, getRowId, money, type Employee } from './data';

const columns: GridColumn<Employee>[] = [
  { id: 'name', header: 'Employee', width: 200 },
  { id: 'role', header: 'Role', width: 200 },
  { id: 'department', header: 'Department', width: 150, filterType: 'select', filterOptions: ['Design', 'Engineering', 'Marketing', 'People', 'Product'] },
  { id: 'status', header: 'Status', width: 130, filterType: 'select', filterOptions: ['Active', 'On leave', 'Contract'] },
  { id: 'salary', header: 'Salary', width: 130, filterType: 'number', format: money },
];
const initial: FilterExpression = { type: 'and', conditions: [
  { type: 'set', columnId: 'department', operator: 'in', values: ['Design', 'Engineering'] },
  { type: 'number', columnId: 'salary', operator: 'greaterThanOrEqual', value: 70000 },
] };

export default function FilterBuilderExample() {
  const [filter, setFilter] = useState<FilterExpression | null>(initial);
  return <>
    <FilterBuilder columns={columns} value={filter} onChange={setFilter} />
    <DataGrid rows={employees} columns={columns} getRowId={getRowId} filterExpression={filter} ariaLabel="Filtered employees" height={420} showToolbar />
    <details className="demo-feedback"><summary>Filter expression</summary><pre>{JSON.stringify(filter, null, 2)}</pre></details>
  </>;
}
