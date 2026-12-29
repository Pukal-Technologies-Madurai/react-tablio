import {trackPointer} from '../drag.js';
import {rangeBox} from '../selection.js';

/** Dragging rows, and dragging the fill handle. A drag outlives the render it began in, so it reads `grid.latest`. */
export function createRowMoves(grid) {
  const {dragCleanup, entryAt, getRowId, isBodyRow, latest, model, viewport} = grid;
  const cellAtPoint = pointer => {
    // Pinned rows and headers are outside the viewport and are never targets.
    const cell = document.elementFromPoint(pointer.clientX, pointer.clientY)?.closest?.('.sg-cell');
    if (!cell || !viewport.current?.contains(cell)) return null;
    return {row: Number(cell.parentElement.dataset.pgRow), col: Number(cell.getAttribute('aria-colindex')) - 1, element: cell};
  };
  const startFill = event => {
    if (event.button !== 0) return;
    event.preventDefault(); event.stopPropagation();
    dragCleanup.current?.();
    let cell = null;
    dragCleanup.current = trackPointer({pointerId: event.pointerId, viewport: viewport.current,
      onMove: pointer => {cell = cellAtPoint(pointer) ?? cell; grid.setFillPreview(latest.current.fillTarget(cell));},
      onDrop: () => {const now = latest.current, area = now.fillTarget(cell); if (area) now.fillCells(rangeBox(now.range), area);},
      onEnd: () => grid.setFillPreview(null)});
  };
  // Moving rows only makes sense while the grid shows them in the application's own order.
  const canMoveRows = grid.canReorderRows && !grid.sort.length && !grid.hierarchical && grid.virtualRowCount === undefined;
  /** Null when the move would change nothing. */
  const dropDestination = ({id, index, position}) => {
    const target = entryAt(index);
    if (!canMoveRows || target?.type !== 'row' || target.id === id) return null;
    let neighbour = index + (position === 'after' ? 1 : -1);
    if (entryAt(neighbour)?.type === 'detail') neighbour += position === 'after' ? 1 : -1;
    return isBodyRow(neighbour) && entryAt(neighbour)?.id === id ? null : target;
  };
  const reorderRow = ({id, index, position}) => {
    const target = dropDestination({id, index, position}), row = model.find(item => getRowId(item) === id);
    if (!target || !row) return false;
    grid.onRowReorder({id, row, targetId: target.id, targetRow: target.row, position});
    const from = model.indexOf(row), to = model.indexOf(target.row);
    grid.setAnnouncement(`${grid.locale.rowMoved} ${to + (from < to ? 0 : 1) + (position === 'after' ? 1 : 0)}`);
    return true;
  };
  const startRowDrag = (event, entry) => {
    if (event.button !== 0 || !canMoveRows) return;
    event.preventDefault();
    dragCleanup.current?.();
    let target = null;
    dragCleanup.current = trackPointer({pointerId: event.pointerId, viewport: viewport.current,
      onMove: pointer => {
        const cell = cellAtPoint(pointer);
        if (!cell) return;
        const box = cell.element.getBoundingClientRect();
        target = {id: entry.id, index: cell.row, position: pointer.clientY > box.top + box.height / 2 ? 'after' : 'before'};
        grid.setRowDrop(latest.current.dropDestination(target) ? target : {id: entry.id});
      },
      onDrop: () => {if (target) latest.current.reorderRow(target);},
      onEnd: () => grid.setRowDrop(null)});
  };
  return {startFill, canMoveRows, dropDestination, reorderRow, startRowDrag};
}
