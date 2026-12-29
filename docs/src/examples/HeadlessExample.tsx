import { useState } from 'react';
import { columnHelper, useTablio } from '@tablio/react/headless';
import { employees, money, type Employee } from './data';

const column = columnHelper<Employee>();
const columns = [
  column.field('name', { header: 'Employee', editable: true, validate: value => value.trim() ? null : 'Enter a name' }),
  column.field('department', { header: 'Department' }),
  column.field('status', { header: 'Status' }),
  column.field('salary', { header: 'Salary', editable: true, editor: 'number', format: value => money(value) }),
];
const arrows = { asc: ' ↑', desc: ' ↓' };

// No DataGrid and no grid stylesheet: this is an ordinary HTML table.
export default function HeadlessExample() {
  const [rows, setRows] = useState(employees);
  const table = useTablio({
    rows, columns, sorting: true, filtering: true, selection: true, pagination: { initialPageSize: 6 },
    onCellEdit: ({ id, columnId, value }) => setRows(all => all.map(row => row.id === id ? { ...row, [columnId]: value } : row)),
  });
  const { editing, filtering, pagination, selection } = table;

  return <div>
    <div className="demo-controls">
      <input type="search" aria-label="Search employees" placeholder="Search…" value={filtering.query} onChange={event => filtering.setQuery(event.target.value)} />
      <span aria-live="polite">{table.rowCount} employees, {selection.selectedCount} selected</span>
    </div>
    <div className="headless-table"><table>
      <caption className="visually-hidden">Employees</caption>
      <thead><tr>
        <th scope="col"><input type="checkbox" aria-label="Select all employees" checked={selection.allSelected} onChange={selection.toggleAll}
          ref={element => { if (element) element.indeterminate = selection.someSelected; }} /></th>
        {table.headers.map(header => <th key={header.id} {...header.getHeaderProps()}>
          <button {...header.getSortProps()}>{header.content}<span aria-hidden="true">{header.direction && arrows[header.direction]}</span></button>
        </th>)}
      </tr></thead>
      <tbody>{table.rows.map(row => <tr key={row.id} className={row.isSelected ? 'is-selected' : undefined}>
        <td><input type="checkbox" aria-label={`Select ${row.row.name}`} checked={row.isSelected} onChange={row.toggleSelected} /></td>
        {row.getCells().map(cell => <td key={cell.id}>
          {cell.isEditing ? <><input {...editing.getInputProps()} />{editing.error && <span role="alert">{editing.error}</span>}</>
            : cell.column.editable ? <button type="button" className="cell-button" onClick={cell.startEdit}>{cell.content}</button> : cell.content}
        </td>)}
      </tr>)}</tbody>
    </table></div>
    <div className="demo-controls">
      <button type="button" disabled={!pagination.canPrevious} onClick={pagination.previousPage}>Previous</button>
      <span aria-live="polite">Page {pagination.page + 1} of {pagination.pageCount}</span>
      <button type="button" disabled={!pagination.canNext} onClick={pagination.nextPage}>Next</button>
    </div>
  </div>;
}
