import { DataGrid, type GridColumn } from '@tablio/react';
import { createConditionalFormat } from '@tablio/react/formatting';
import { useGridLook } from './look';

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
type Forecast = { city: string } & Record<typeof days[number], number>;
const rows: Forecast[] = ([
  ['Oslo', -6, -4, -1, 2, 1, -3], ['Lisbon', 14, 15, 17, 16, 14, 13], ['Madurai', 30, 31, 31, 32, 30, 29],
  ['Nairobi', 24, 25, 23, 22, 24, 26], ['Kyoto', 4, 6, 8, 5, 3, 4], ['Quito', 18, 17, 19, 18, 16, 17],
] as const).map(([city, ...values]) => ({ city, ...Object.fromEntries(days.map((day, index) => [day, values[index]])) }) as Forecast);
const columns: GridColumn<Forecast>[] = [
  { id: 'city', header: 'City', width: 100, render: ({ value }) => <strong>{value}</strong> },
  ...days.map(day => ({ id: day, header: day, width: 66, sortable: false, format: (value: unknown) => `${String(value).replace('-', '−')}°` })),
];
const getCellFormat = createConditionalFormat<Forecast>([{ type: 'scale', columnId: days, colors: ['#8fc4f5', '#e9f5d8', '#ffd35c', '#f2643d'], min: -6, max: 32 }], columns);

export default function Weather() {
  return <div className="live"><DataGrid rows={rows} columns={columns} getRowId={row => row.city} getCellFormat={getCellFormat} height={310} rowHeight={44} ariaLabel="Six-day forecast" enableColumnMenu={false} {...useGridLook()} /></div>;
}
