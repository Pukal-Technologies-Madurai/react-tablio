import { useState } from 'react';
import { DataGrid, useGridHistory, type GridColumn } from '@tablio/react';
import '@tablio/react/style.css';

type Task = { id: number; task: string; owner: string; start: string; hours: number };
const tasks: Task[] = ['Plan', 'Design', 'Build', 'Test', 'Document', 'Review', 'Release', 'Support'].map((task, index) => ({
  id: index + 1, task, owner: index ? '' : 'Priya', start: index < 2 ? `2027-01-0${index + 4}` : '', hours: index < 2 ? (index + 1) * 4 : 0,
}));
const columns: GridColumn<Task>[] = [
  { id: 'task', header: 'Task', width: 180, editable: true },
  { id: 'owner', header: 'Owner', width: 150, editable: true },
  { id: 'start', header: 'Start', width: 150, editable: true, editor: 'date' },
  { id: 'hours', header: 'Hours', width: 120, editable: true, editor: 'number', validate: value => Number(value) <= 100 ? null : 'Use at most 100 hours' },
];
const getRowId = (row: Task) => row.id;

export default function FillReorderExample() {
  const history = useGridHistory(tasks, { columns, getRowId });
  const [error, setError] = useState('');
  return <>
    <div className="demo-controls">
      <button className="button subtle" disabled={!history.canUndo} onClick={history.undo}>Undo</button>
      <button className="button subtle" disabled={!history.canRedo} onClick={history.redo}>Redo</button>
    </div>
    <DataGrid rows={history.rows} columns={columns} getRowId={getRowId} ariaLabel="Project tasks" height={400}
      cellSelection enableFillHandle onCellEdit={history.onCellEdit}
      onPasteCells={changes => { setError(''); history.onPasteCells(changes); }}
      onRowReorder={history.onRowReorder} onEditError={cause => setError(cause instanceof Error ? cause.message : String(cause))} />
    <p className="demo-feedback" role="status">{error}</p>
  </>;
}
