import { DataGrid, type GridColumn } from '@tablio/react';
import { themeVariables } from '@tablio/react/themes';
import '@tablio/react/style.css';

type Student = { id: number; name: string; maths: number; physics: number; history: number };
const rows: Student[] = [
  { id: 1, name: 'Ananya Rao', maths: 94, physics: 91, history: 78 },
  { id: 2, name: 'Felix Brandt', maths: 72, physics: 80, history: 88 },
  { id: 3, name: 'Grace Nakamura', maths: 88, physics: 76, history: 95 },
  { id: 4, name: 'Idris Bello', maths: 61, physics: 67, history: 74 },
  { id: 5, name: 'Lucia Moreno', maths: 83, physics: 89, history: 81 },
];
const mean = (row: Student) => Math.round((row.maths + row.physics + row.history) / 3);
const grade = (mark: number) => mark >= 85 ? 'A' : mark >= 75 ? 'B' : 'C';
const mark = (id: 'maths' | 'physics' | 'history', header: string): GridColumn<Student> => ({ id, header, width: 104 });
const columns: GridColumn<Student>[] = [
  { id: 'name', header: 'Candidate', width: 142 },
  mark('maths', 'Maths'), mark('physics', 'Physics'), mark('history', 'History'),
  { id: 'mean', header: 'Average', width: 116, valueGetter: mean, render: ({ value }) => (
    <span style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700 }}>{value}
      <span style={{ display: 'grid', placeItems: 'center', width: 26, height: 26, borderRadius: '50%', border: '2px solid #7a1f2b', color: '#7a1f2b' }}>{grade(value)}</span></span>
  ) },
];
const style = themeVariables({ background: '#fffdfa', foreground: '#33211f', headerBackground: '#7a1f2b', headerForeground: '#fff4ec', border: '#ecdcd6',
  accent: '#7a1f2b', hover: '#7a1f2b0f', fontFamily: 'Cambria, Georgia, serif', fontSize: 15, borderRadius: 6 });

export default function ExamResults() {
  return <DataGrid rows={rows} columns={columns} getRowId={row => row.id} height={278} rowHeight={46} style={style}
    initialState={{ sort: [{ id: 'mean', direction: 'desc' }] }} ariaLabel="Exam results" />;
}
