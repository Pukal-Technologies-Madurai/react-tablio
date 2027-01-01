const r=`import { DataGrid, type GridColumn } from '@tablio/react';\r
import { themeVariables } from '@tablio/react/themes';\r
import '@tablio/react/style.css';\r
\r
type Student = { id: number; name: string; maths: number; physics: number; history: number };\r
const rows: Student[] = [\r
  { id: 1, name: 'Ananya Rao', maths: 94, physics: 91, history: 78 },\r
  { id: 2, name: 'Felix Brandt', maths: 72, physics: 80, history: 88 },\r
  { id: 3, name: 'Grace Nakamura', maths: 88, physics: 76, history: 95 },\r
  { id: 4, name: 'Idris Bello', maths: 61, physics: 67, history: 74 },\r
  { id: 5, name: 'Lucia Moreno', maths: 83, physics: 89, history: 81 },\r
];\r
const mean = (row: Student) => Math.round((row.maths + row.physics + row.history) / 3);\r
const grade = (mark: number) => mark >= 85 ? 'A' : mark >= 75 ? 'B' : 'C';\r
const mark = (id: 'maths' | 'physics' | 'history', header: string): GridColumn<Student> => ({ id, header, width: 104 });\r
const columns: GridColumn<Student>[] = [\r
  { id: 'name', header: 'Candidate', width: 142 },\r
  mark('maths', 'Maths'), mark('physics', 'Physics'), mark('history', 'History'),\r
  { id: 'mean', header: 'Average', width: 116, valueGetter: mean, render: ({ value }) => (\r
    <span style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700 }}>{value}\r
      <span style={{ display: 'grid', placeItems: 'center', width: 26, height: 26, borderRadius: '50%', border: '2px solid #7a1f2b', color: '#7a1f2b' }}>{grade(value)}</span></span>\r
  ) },\r
];\r
const style = themeVariables({ background: '#fffdfa', foreground: '#33211f', headerBackground: '#7a1f2b', headerForeground: '#fff4ec', border: '#ecdcd6',\r
  accent: '#7a1f2b', hover: '#7a1f2b0f', fontFamily: 'Cambria, Georgia, serif', fontSize: 15, borderRadius: 6 });\r
\r
export default function ExamResults() {\r
  return <DataGrid rows={rows} columns={columns} getRowId={row => row.id} height={278} rowHeight={46} style={style}\r
    initialState={{ sort: [{ id: 'mean', direction: 'desc' }] }} ariaLabel="Exam results" />;\r
}\r
`;export{r as default};
