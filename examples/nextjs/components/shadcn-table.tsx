'use client';
import {useState} from 'react';
import {columnHelper, useTablio} from '@tablio/react/headless';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from '@/components/ui/table';
import type {Employee} from '@/lib/employees';

const column = columnHelper<Employee>();
const columns = [
  column.field('name', {header: 'Name', editable: true, validate: value => value.trim() ? null : 'Enter a name'}),
  column.field('department', {header: 'Department'}),
  column.field('status', {header: 'Status'}),
  column.field('salary', {header: 'Salary', editable: true, editor: 'number', format: value => `$${value.toLocaleString('en-US')}`}),
];

export function ShadcnTable({initialRows}: {initialRows: Employee[]}) {
  const [rows, setRows] = useState(initialRows);
  const table = useTablio({rows, columns, sorting: true, filtering: true, selection: true, pagination: {initialPageSize: 8},
    onCellEdit: ({id, columnId, value}) => setRows(all => all.map(row => row.id === id ? {...row, [columnId]: value} : row))});
  const {editing, filtering, pagination, selection} = table;
  return <div className="space-y-4">
    <Input type="search" aria-label="Search employees" placeholder="Search employees…" className="max-w-sm" value={filtering.query} onChange={event => filtering.setQuery(event.target.value)} />
    <div className="rounded-md border"><Table>
      <TableHeader><TableRow>
        <TableHead className="w-10"><input type="checkbox" aria-label="Select all" checked={selection.allSelected} ref={element => {if (element) element.indeterminate = selection.someSelected;}} onChange={selection.toggleAll} /></TableHead>
        {table.headers.map(header => <TableHead key={header.id} {...header.getHeaderProps()}>
          <Button variant="ghost" size="sm" className="-ml-3" {...header.getSortProps()}>{header.content}{header.direction === 'asc' ? ' ↑' : header.direction === 'desc' ? ' ↓' : ''}</Button>
        </TableHead>)}
      </TableRow></TableHeader>
      <TableBody>{table.rows.map(row => <TableRow key={row.id} data-state={row.isSelected ? 'selected' : undefined}>
        <TableCell><input type="checkbox" aria-label={`Select ${row.row.name}`} checked={row.isSelected} onChange={row.toggleSelected} /></TableCell>
        {row.getCells().map(cell => <TableCell key={cell.id} onDoubleClick={cell.startEdit}>
          {cell.isEditing ? <><Input {...editing.getInputProps()} />{editing.error && <p role="alert" className="text-destructive text-xs">{editing.error}</p>}</>
            : cell.column.editable ? <button type="button" className="cursor-text" title="Edit" onClick={cell.startEdit}>{cell.content}</button> : cell.content}
        </TableCell>)}
      </TableRow>)}</TableBody>
    </Table></div>
    <div className="flex items-center justify-end gap-2 text-sm">
      <span className="text-muted-foreground mr-auto">{selection.selectedCount} of {table.rowCount} selected</span>
      <Button variant="outline" size="sm" disabled={!pagination.canPrevious} onClick={pagination.previousPage}>Previous</Button>
      <Button variant="outline" size="sm" disabled={!pagination.canNext} onClick={pagination.nextPage}>Next</Button>
    </div>
  </div>;
}
