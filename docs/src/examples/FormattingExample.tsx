import { DataGrid, type GridColumn } from '@tablio/react';
import { createConditionalFormat } from '@tablio/react/formatting';
import '@tablio/react/style.css';
import { employees, getRowId, money, type Employee } from './data';

const columns: GridColumn<Employee>[] = [
  { id: 'name', header: 'Employee', width: 200 },
  { id: 'department', header: 'Department', width: 150 },
  { id: 'status', header: 'Status', width: 140 },
  { id: 'progress', header: 'Target', width: 130, format: value => `${value}%` },
  { id: 'salary', header: 'Salary', width: 140, format: money },
];
// Created once. When rows change, memoize it with useMemo.
const getCellFormat = createConditionalFormat<Employee>([
  // Without columnId a rule formats the whole row.
  { when: { type: 'text', columnId: 'status', operator: 'equals', value: 'On leave' }, style: { fontStyle: 'italic', color: '#5b6673' } },
  { columnId: 'progress', when: value => value < 60, style: { backgroundColor: '#fde2e1', color: '#8c1d18', fontWeight: 600 }, title: 'Below 60%' },
  { type: 'scale', columnId: 'salary', colors: ['#ffffff', '#8fd3b0'] },
], columns, employees);

export default function FormattingExample() {
  return <DataGrid rows={employees} columns={columns} getRowId={getRowId} getCellFormat={getCellFormat} ariaLabel="Formatted employees" height={480} />;
}
