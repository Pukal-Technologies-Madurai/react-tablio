'use client';
import {useState} from 'react';
import {DataGrid, columnHelper} from '@tablio/react';
import {persistState, statusBar} from '@tablio/react/plugins';
import type {Employee} from '@/lib/employees';

// Columns hold functions, which cannot cross from a server component, so they are defined here.
const column = columnHelper<Employee>();
const columns = [
  column.field('name', {header: 'Name', width: 220, editable: true}),
  column.field('department', {header: 'Department'}),
  column.field('status', {header: 'Status'}),
  column.field('salary', {header: 'Salary', editable: true, editor: 'number', format: value => `$${value.toLocaleString('en-US')}`}),
];
const getRowId = (row: Employee) => row.id;
const plugins = [persistState({key: 'employees'}), statusBar()];

export function EmployeeGrid({rows: initialRows}: {rows: Employee[]}) {
  const [rows, setRows] = useState(initialRows);
  return <DataGrid rows={rows} columns={columns} getRowId={getRowId} plugins={plugins} ariaLabel="Employees" height={480} showToolbar showQuickFilter cellSelection
    onCellEdit={({id, columnId, value}) => setRows(all => all.map(row => row.id === id ? {...row, [columnId]: value} : row))} />;
}
