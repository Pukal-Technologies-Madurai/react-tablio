import { useState } from 'react';
import { DataGrid, columnHelper, type GridEditorProps, type GridEditors } from '@tablio/react';
import '@tablio/react/style.css';
import { employees, getRowId, type Employee } from './data';

/** An editor for any number column. What it passes to onChange is saved as it is. */
function RangeEditor({ value, onChange, onCommit, label }: GridEditorProps<Employee, number>) {
  return <span className="range-editor">
    <input type="range" min={0} max={100} autoFocus aria-label={label} value={value} onChange={event => onChange(Number(event.target.value))}
      onKeyDown={event => { if (event.key === 'Enter') onCommit(); }} />
    <output>{value}%</output>
  </span>;
}
const editors: GridEditors<Employee> = { range: RangeEditor };

const column = columnHelper<Employee>();
const columns = [
  column.field('name', { header: 'Employee', width: 200 }),
  column.field('department', { header: 'Department', width: 150 }),
  column.field('progress', {
    header: 'Target', width: 220, editable: true, editor: 'range',
    // `value` is a number here, because `progress` is.
    render: ({ value }) => <span className="progress-cell"><meter min={0} max={100} value={value} aria-label={`${value}%`} />{value}%</span>,
    renderHeader: ({ label, direction }) => <>🎯 {label}{direction && <small> ({direction === 'asc' ? 'lowest' : 'highest'} first)</small>}</>,
  }),
];

export default function CustomRenderingExample() {
  const [rows, setRows] = useState(employees);
  return <DataGrid rows={rows} columns={columns} getRowId={getRowId} editors={editors} ariaLabel="Employee targets" height={420}
    showQuickFilter pagination pageSize={8}
    onCellEdit={({ id, columnId, value }) => setRows(all => all.map(row => row.id === id ? { ...row, [columnId]: value } : row))}
    renderNoRows={() => <p>No one matches. Try another name.</p>}
    renderPagination={({ page, pageCount, setPage }) => <span className="page-dots">{Array.from({ length: pageCount }, (_, index) =>
      <button key={index} type="button" aria-label={`Page ${index + 1}`} aria-current={index === page ? 'page' : undefined} onClick={() => setPage(index)}>{index + 1}</button>)}</span>} />;
}
