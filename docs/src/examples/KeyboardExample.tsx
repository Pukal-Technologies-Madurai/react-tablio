import { useState } from 'react';
import { DataGrid, useGridHistory, type GridColumn } from '@tablio/react';
import '@tablio/react/style.css';
import { employees, getRowId, money, type Employee } from './data';

const columns: GridColumn<Employee>[] = [
  { id: 'name', header: 'Employee', width: 200, editable: true, validate: value => String(value).trim() ? null : 'Enter a name' },
  { id: 'role', header: 'Role', width: 200, editable: true },
  { id: 'department', header: 'Department', width: 160, editable: true, editor: 'select', editorOptions: ['Design', 'Engineering', 'People', 'Marketing', 'Product'] },
  { id: 'salary', header: 'Salary', width: 130, editable: true, editor: 'number', format: money },
];

export default function KeyboardExample() {
  const [exit, setExit] = useState(false);
  const history = useGridHistory(employees, { getRowId, columns });
  return <div>
    <div className="demo-controls">
      <label><input type="checkbox" checked={exit} onChange={event => setExit(event.target.checked)} /> Tab leaves the grid</label>
      <button className="button subtle">Before the grid</button>
    </div>
    <DataGrid rows={history.rows} columns={columns} getRowId={getRowId} height={420} rowHeight={44} ariaLabel="Employees, by keyboard"
      tabNavigation={exit ? 'exit' : 'cells'} enableRowSelection cellSelection onCellEdit={history.onCellEdit} onPasteCells={history.onPasteCells}
      renderDetailPanel={({ row }) => <p style={{ padding: '0 16px' }}>{row.name} works in {row.department}. Write to {row.email}.</p>} detailRowHeight={72} />
    <div className="demo-controls"><button className="button subtle">After the grid</button></div>
  </div>;
}
