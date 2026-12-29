'use client';
import {columnHelper, useTablio} from '@tablio/react/headless';
import type {Employee} from '@/lib/employees';

const column = columnHelper<Employee>();
const columns = [
  column.field('name', {header: 'Name'}),
  column.field('department', {header: 'Department'}),
  column.field('status', {header: 'Status', render: ({value}) =>
    <span className={`rounded-full px-2 py-0.5 text-xs ${value === 'Active' ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'}`}>{value}</span>}),
  column.field('salary', {header: 'Salary', format: value => `$${value.toLocaleString('en-US')}`}),
];
const arrows = {asc: '↑', desc: '↓'};
const button = 'rounded border px-3 py-1 hover:bg-slate-100 disabled:opacity-40';

/** Your own markup and classes. No grid stylesheet is involved. */
export function TailwindTable({rows}: {rows: Employee[]}) {
  const table = useTablio({rows, columns, sorting: true, filtering: true, pagination: {initialPageSize: 8}});
  const {filtering, pagination} = table;
  return <div className="overflow-hidden rounded-xl border shadow-sm">
    <div className="flex items-center justify-between border-b p-3">
      <input type="search" aria-label="Search employees" placeholder="Search…" className="w-64 rounded border px-3 py-1.5"
        value={filtering.query} onChange={event => filtering.setQuery(event.target.value)} />
      <span aria-live="polite" className="text-sm text-slate-600">{table.rowCount} employees</span>
    </div>
    <table className="w-full text-left text-sm">
      <thead className="bg-slate-50"><tr>{table.headers.map(header => <th key={header.id} {...header.getHeaderProps()} className="px-4 py-2">
        <button {...header.getSortProps()} className="font-semibold hover:underline">{header.content} <span aria-hidden>{header.direction && arrows[header.direction]}</span></button>
      </th>)}</tr></thead>
      <tbody className="divide-y">{table.rows.map(row => <tr key={row.id} className="hover:bg-slate-50">
        {row.getCells().map(cell => <td key={cell.id} className="px-4 py-2">{cell.content}</td>)}
      </tr>)}</tbody>
    </table>
    <div className="flex items-center justify-end gap-3 border-t p-3 text-sm">
      <button type="button" className={button} disabled={!pagination.canPrevious} onClick={pagination.previousPage}>Previous</button>
      <span aria-live="polite">Page {pagination.page + 1} of {pagination.pageCount}</span>
      <button type="button" className={button} disabled={!pagination.canNext} onClick={pagination.nextPage}>Next</button>
    </div>
  </div>;
}
