/**
 * Follows one pointer until it is released. Near the edges of `viewport` it keeps scrolling along `axis`,
 * so a drag can reach rows or columns that were not rendered when it started. Escape cancels.
 * onMove may return false to say that the drag has not begun yet.
 */
export function trackPointer({pointerId, viewport, axis = 'y', onMove, onDrop, onEnd}) {
  const [point, from, to, size, position] = axis === 'x' ? ['clientX', 'left', 'right', 'width', 'scrollLeft'] : ['clientY', 'top', 'bottom', 'height', 'scrollTop'];
  let last = null, timer = null;
  const scroll = () => {
    const box = viewport.getBoundingClientRect(), edge = Math.min(32, box[size] / 4);
    const speed = last[point] < box[from] + edge ? -1 : last[point] > box[to] - edge ? 1 : 0;
    if (!speed || !box[size]) return;
    const before = viewport[position];
    viewport[position] += speed * 14;
    if (viewport[position] !== before) onMove(last);
  };
  const move = pointer => {
    if (pointer.pointerId !== pointerId) return;
    last = pointer;
    if (onMove(pointer) !== false) timer ??= setInterval(scroll, 30);
  };
  const finish = () => {
    clearInterval(timer);
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', drop);
    window.removeEventListener('pointercancel', finish); window.removeEventListener('keydown', key, true);
    onEnd();
  };
  const drop = pointer => {
    if (pointer.pointerId !== pointerId) return;
    // A busy browser can skip the last moves, so the place of release decides.
    if (last) {onMove(pointer); onDrop();}
    finish();
  };
  const key = event => {if (event.key === 'Escape') {event.preventDefault(); event.stopPropagation(); finish();}};
  window.addEventListener('pointermove', move); window.addEventListener('pointerup', drop);
  window.addEventListener('pointercancel', finish); window.addEventListener('keydown', key, true);
  return finish;
}

/** Returns a new array with one row placed before or after another. */
export function moveRow(rows, getRowId, {id, targetId, position}) {
  const from = rows.findIndex(row => getRowId(row) === id);
  if (from < 0 || !rows.some(row => getRowId(row) === targetId)) throw new Error('Move refers to an unknown row');
  if (id === targetId) return rows;
  const next = rows.filter((_, index) => index !== from);
  next.splice(next.findIndex(row => getRowId(row) === targetId) + (position === 'after' ? 1 : 0), 0, rows[from]);
  return next.every((row, index) => row === rows[index]) ? rows : next;
}
