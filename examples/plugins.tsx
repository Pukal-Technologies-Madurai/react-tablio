import {DataGrid, columnHelper, type GridEditorProps, type GridEditors} from '@tablio/react';
import {definePlugin, persistState, statusBar} from '@tablio/react/plugins';

type Review = {id: number; product: string; rating: number};
const column = columnHelper<Review>();
const columns = [
  column.field('product', {header: 'Product'}),
  column.field('rating', {header: 'Rating', editable: true, editor: 'stars', render: ({value}) => '★'.repeat(value),
    renderHeader: ({label, direction}) => <em>{label}{direction === 'desc' && ' (best first)'}</em>}),
];

/** A reusable editor. What it passes to onChange is saved as it is. */
function StarsEditor({value, onChange, onCommit, label}: GridEditorProps<Review, number>) {
  return <input type="range" min={1} max={5} autoFocus aria-label={label} value={value}
    onChange={event => onChange(Number(event.target.value))} onKeyDown={event => {if (event.key === 'Enter') onCommit();}} />;
}
const editors: GridEditors<Review> = {stars: StarsEditor};

const deleteRows = (onDelete: (id: string | number) => void) => definePlugin<Review>({
  name: 'delete-rows',
  onCellKeyDown(event, {rowId}) {if (event.key === 'Delete') {event.preventDefault(); onDelete(rowId);}},
  getMenuItems: ({columnId, api}) => [{key: 'csv', label: `Export (${columnId} menu)`, onSelect: () => console.log(api.exportCsv())}],
});
const plugins = [persistState({key: 'reviews', include: ['columns', 'sort']}), statusBar(), deleteRows(id => console.log('delete', id))];
const getRowId = (row: Review) => row.id;

export function Reviews({rows}: {rows: Review[]}) {
  return <DataGrid rows={rows} columns={columns} getRowId={getRowId} plugins={plugins} editors={editors} cellSelection pagination
    onCellEdit={change => console.log(change)}
    renderPagination={({page, pageCount, setPage}) => <button onClick={() => setPage(page + 1)}>{page + 1}/{pageCount}</button>}
    renderNoRows={() => <strong>No reviews yet</strong>} />;
}

// The value type of a field reaches its callbacks, and unknown fields are rejected.
// @ts-expect-error `value` is a number, which has no toUpperCase.
column.field('rating', {format: value => value.toUpperCase()});
// @ts-expect-error Review has no such field.
column.field('missing');
