import { Redo2, Undo2 } from 'lucide-react';
import { DataGrid, useGridHistory, type GridColumn } from '@tablio/react';
import { useGridLook } from './look';

type Ad = { id: number; item: string; place: string; price: number };
const ads: Ad[] = [
  { id: 1, item: 'Oak writing desk', place: 'Finch Lane', price: 140 }, { id: 2, item: 'Bycicle, one owner', place: 'Mill Road', price: 95 },
  { id: 3, item: 'Upright piano', place: 'Harbour St', price: 420 }, { id: 4, item: 'Box of vinyl records', place: 'Vale Close', price: 60 },
];
const columns: GridColumn<Ad>[] = [
  { id: 'item', header: 'For sale', width: 190, editable: true, validate: value => String(value).trim() ? null : 'Say what you are selling' },
  { id: 'place', header: 'Where', width: 120, editable: true },
  { id: 'price', header: 'Price', width: 100, editable: true, editor: 'number', format: value => `$${value}`, validate: value => Number(value) > 0 ? null : 'Enter a price above 0' },
];
const getRowId = (row: Ad) => row.id;

export default function Classifieds() {
  const history = useGridHistory(ads, { columns, getRowId });
  return <div className="live">
    <DataGrid rows={history.rows} columns={columns} getRowId={getRowId} onCellEdit={history.onCellEdit} height={242} rowHeight={48} ariaLabel="Classified ads" {...useGridLook()} />
    <div className="live-bar"><button className="button secondary" disabled={!history.canUndo} onClick={history.undo}><Undo2 size={15} />Undo</button><button className="button secondary" disabled={!history.canRedo} onClick={history.redo}><Redo2 size={15} />Redo</button></div>
  </div>;
}
