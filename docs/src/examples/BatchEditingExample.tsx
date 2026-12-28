import { useState } from 'react';
import { DataGrid, useBatchEditing, type GridColumn } from '@tablio/react';
import '@tablio/react/style.css';
import { employees, getRowId, money, type Employee } from './data';

const columns: GridColumn<Employee>[] = [
  { id: 'name', header: 'Employee', width: 200, editable: true, validate: value => String(value).trim() ? null : 'Name is required' },
  { id: 'role', header: 'Role', width: 200, editable: true },
  { id: 'status', header: 'Status', width: 140, editable: true, editor: 'select', editorOptions: ['Active', 'On leave', 'Contract'] },
  { id: 'salary', header: 'Salary', width: 140, editable: true, editor: 'number', format: money, validate: value => Number(value) >= 0 ? null : 'Salary must be zero or more' },
];

export default function BatchEditingExample() {
  const [rows, setRows] = useState<readonly Employee[]>(employees);
  const [offline, setOffline] = useState(false);
  const batch = useBatchEditing(rows, { getRowId, columns, onSave: async changes => {
    // Replace this delay with a request that sends `changes`.
    await new Promise(resolve => setTimeout(resolve, 400));
    if (offline) throw new Error('The server could not be reached. Your changes are still here.');
    setRows(previous => previous.map(row => changes.filter(change => change.id === row.id)
      .reduce<Employee>((next, change) => ({ ...next, [change.columnId]: change.value }), row)));
  } });

  return <>
    <div className="demo-controls">
      <button className="button primary" disabled={!batch.hasChanges || batch.saving} onClick={() => void batch.save()}>{batch.saving ? 'Saving…' : 'Save changes'}</button>
      <button className="button subtle" disabled={!batch.hasChanges || batch.saving} onClick={batch.discard}>Discard</button>
      <label className="push-right"><input type="checkbox" checked={offline} onChange={event => setOffline(event.target.checked)} />Make saving fail</label>
    </div>
    <DataGrid rows={batch.rows} columns={columns} getRowId={getRowId} ariaLabel="Employees with batch editing" height={460} cellSelection
      onCellEdit={batch.onCellEdit} onPasteCells={batch.onPasteCells} getCellFormat={batch.getCellFormat} />
    <p className="demo-feedback" role="status">{batch.error instanceof Error ? batch.error.message
      : batch.hasChanges ? `${batch.changes.length} unsaved ${batch.changes.length === 1 ? 'change' : 'changes'}` : 'Everything is saved.'}</p>
  </>;
}
