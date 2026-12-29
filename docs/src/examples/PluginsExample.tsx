import { useMemo, useState } from 'react';
import { DataGrid } from '@tablio/react';
import { definePlugin, persistState, statusBar } from '@tablio/react/plugins';
import '@tablio/react/style.css';
import { columns } from './columns';
import { employees, getRowId, type Employee } from './data';

/** Your own plugin: the Delete key and a menu entry. */
const removeRows = (onRemove: (id: string | number) => void, onExport: (csv: string) => void) => definePlugin<Employee>({
  name: 'remove-rows',
  onCellKeyDown(event, { rowId }) {
    if (event.key !== 'Delete') return;
    event.preventDefault(); // The grid ignores a key that a plugin has handled.
    onRemove(rowId);
  },
  getMenuItems: ({ api }) => [{ key: 'csv', label: 'Export view as CSV', onSelect: () => onExport(api.exportCsv()) }],
});

export default function PluginsExample() {
  const [rows, setRows] = useState(employees);
  const [message, setMessage] = useState('Sort or resize a column, then reload the page.');
  const plugins = useMemo(() => [
    persistState({ key: 'tablio-docs-plugins', include: ['columns', 'sort'] }),
    statusBar(),
    removeRows(
      id => setRows(all => all.filter(row => row.id !== id)),
      csv => setMessage(`The CSV has ${csv.split('\r\n').length - 1} rows.`),
    ),
  ], []);
  return <div>
    <p className="demo-feedback" role="status">{message}</p>
    <DataGrid rows={rows} columns={columns} getRowId={getRowId} plugins={plugins} cellSelection ariaLabel="Employees with plugins" height={460} rowHeight={48} />
  </div>;
}
