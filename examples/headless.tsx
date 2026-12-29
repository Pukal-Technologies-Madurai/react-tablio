import {useState} from 'react';
import {columnHelper, useTablio, useVirtualization} from '@tablio/react/headless';

type Employee = {id: number; name: string; department: string; salary: number};
const column = columnHelper<Employee>();
const columns = [
  column.field('name', {header: 'Name', editable: true, validate: value => value.trim() ? null : 'Enter a name'}),
  column.field('department', {header: 'Department'}),
  // `value` is a number here, because `salary` is.
  column.field('salary', {header: 'Salary', editable: true, editor: 'number', format: value => `$${value.toFixed(0)}`}),
  column.computed('monthly', row => row.salary / 12, {header: 'Monthly', format: value => value.toFixed(2)}),
];

/** Your own markup and styles; the hook sorts, searches, pages, selects and edits. */
export function EmployeeTable({initialRows}: {initialRows: Employee[]}) {
  const [rows, setRows] = useState(initialRows);
  const table = useTablio({rows, columns, sorting: true, filtering: true, selection: true, pagination: {initialPageSize: 10},
    onCellEdit: ({id, columnId, value}) => setRows(all => all.map(row => row.id === id ? {...row, [columnId]: value} : row))});
  const {editing, pagination} = table;
  return <section>
    <input type="search" aria-label="Search" value={table.filtering.query} onChange={event => table.filtering.setQuery(event.target.value)} />
    <table>
      <thead><tr>{table.headers.map(header => <th key={header.id} {...header.getHeaderProps()}><button {...header.getSortProps()}>{header.content}</button></th>)}</tr></thead>
      <tbody>{table.rows.map(row => <tr key={row.id} aria-selected={row.isSelected} onClick={row.toggleSelected}>
        {row.getCells().map(cell => <td key={cell.id} onDoubleClick={cell.startEdit}>
          {cell.isEditing ? <><input {...editing.getInputProps()} />{editing.error && <span role="alert">{editing.error}</span>}</> : cell.content}
        </td>)}
      </tr>)}</tbody>
    </table>
    <button disabled={!pagination.canPrevious} onClick={pagination.previousPage}>Previous</button>
    <span>{pagination.page + 1} of {pagination.pageCount}</span>
    <button disabled={!pagination.canNext} onClick={pagination.nextPage}>Next</button>
  </section>;
}

/** Group rows need `grouping`; then each row is a group or a data row. */
export function EmployeesByDepartment({rows}: {rows: Employee[]}) {
  const table = useTablio({rows, columns, grouping: {initialGroupBy: ['department'], aggregations}});
  return <ul>{table.rows.map(row => row.type === 'group'
    ? <li key={row.id}><button aria-expanded={row.isExpanded} onClick={row.toggleExpanded}>{String(row.key)} ({row.rowCount}), {String(row.aggregates.salary)}</button></li>
    : <li key={row.id}>{row.row.name}</li>)}</ul>;
}
const aggregations = {salary: 'sum'} as const;

export function LongList({names}: {names: string[]}) {
  const list = useVirtualization({count: names.length, rowHeight: 28});
  return <div {...list.containerProps} style={{...list.containerProps.style, height: 320}}>
    <div style={{height: list.totalHeight}}>{list.items.map(({index, top, height}) =>
      <div key={index} style={{position: 'absolute', top, height}}>{names[index]}</div>)}</div>
  </div>;
}
