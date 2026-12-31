import {resolvedColumnState} from '../core/grid-state.js';
import {placeAt, screenX} from '../column-layout.js';
import {trackPointer} from '../drag.js';
import {clamp} from './shared.js';

/** Resizing and reordering columns. */
export function createColumnMoves(grid) {
  const {changeColumns, columnState, columns, dragCleanup, layout, setColumnDrag, setResizing, suppressClick, viewport} = grid;
  /** Every data column with its pinned section, in display order; hidden ones keep their place. */
  const arrangedColumns = () => {
    const states = resolvedColumnState(columns, columnState), section = {left: 0, right: 2};
    return states.sort((a, b) => (section[a.pinned] ?? 1) - (section[b.pinned] ?? 1) || a.order - b.order);
  };
  const placeColumn = (id, targetId, position) => {
    const before = arrangedColumns().map(item => item.id), ordered = before.filter(item => item !== id);
    if (id === targetId || ordered.length === before.length || !ordered.includes(targetId)) return;
    ordered.splice(ordered.indexOf(targetId) + (position === 'after' ? 1 : 0), 0, id);
    if (ordered.every((item, index) => item === before[index])) return;
    const states = new Map(columnState.map(item => [item.id, item]));
    grid.commitColumns(ordered.map((item, order) => ({...states.get(item), id: item, order})));
    grid.setAnnouncement(`${grid.nameOf(id)} ${grid.locale.columnMoved} ${ordered.indexOf(id) + 1}`);
  };
  const resizeTo = (item, width) => {
    const patches = {};
    // Stretched columns before this one keep their size, so its edge stays under the pointer. Later ones take up the change.
    for (const other of layout.items) if (other.index < item.index && other.stretched) patches[other.column.id] = {width: other.width};
    patches[item.column.id] = {width: clamp(Math.round(width), item.column.minWidth ?? 48, item.column.maxWidth ?? 2000)};
    changeColumns(patches);
  };
  const startResize = (event, item) => {
    if (event.button !== 0) return;
    event.preventDefault();
    dragCleanup.current?.();
    const x = grid.inlineX(event.clientX);
    setResizing(item.column.id);
    const move = pointer => resizeTo(item, item.width + grid.inlineX(pointer.clientX) - x);
    const finish = () => {
      setResizing(null);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', finish); window.removeEventListener('pointercancel', finish);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', finish); window.addEventListener('pointercancel', finish);
    dragCleanup.current = finish;
  };
  // Pointer events cover mouse, pen and touch; HTML drag events are unreliable on touch screens.
  const startReorder = (event, item) => {
    suppressClick.current = false;
    if (event.button !== 0 || item.column.internal || event.target.closest('.pg-resize,.pg-menu-button,input')) return;
    dragCleanup.current?.();
    const {clientX: x, clientY: y, pointerId} = event, {id} = item.column, el = viewport.current;
    const scrolled = () => ({left: Math.abs(el.scrollLeft), width: el.clientWidth});
    const grabbed = grid.inlineX(x) - screenX(item, scrolled());
    let dragging = false, place = null;
    dragCleanup.current = trackPointer({pointerId, viewport: el, axis: 'x',
      onMove: pointer => {
        dragging ||= Math.hypot(pointer.clientX - x, pointer.clientY - y) > 6;
        if (!dragging) return false;
        const bar = grid.canGroup && grid.groupBarRef.current?.getBoundingClientRect();
        const overBar = bar && pointer.clientY >= bar.top && pointer.clientY <= bar.bottom && pointer.clientX >= bar.left && pointer.clientX <= bar.right;
        const next = overBar ? {id, group: true} : {id, ...placeAt(layout, item, grid.inlineX(pointer.clientX) - grabbed, scrolled())};
        if (!place || place.group !== next.group || place.index !== next.index) setColumnDrag(next);
        place = next;
        grid.ghostPoint.current = {x: pointer.clientX, y: pointer.clientY}; grid.moveGhost();
      },
      onDrop: () => {
        if (!dragging) return;
        // The click that follows a drag must not sort the column.
        suppressClick.current = true;
        setTimeout(() => {suppressClick.current = false;}, 0);
        if (place.group) {if (!grid.groupBy.includes(id)) grid.toggleGroupBy(id);}
        else if (place.target) placeColumn(id, place.target, place.position);
      },
      onEnd: () => setColumnDrag(null)});
  };
  return {arrangedColumns, placeColumn, resizeBy: (item, delta) => resizeTo(item, item.width + delta), startResize, startReorder};
}
