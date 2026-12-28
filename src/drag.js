/**
 * Follows one pointer until it is released. Near the top or bottom of `viewport` it keeps scrolling,
 * so a drag can reach rows that were not rendered when it started. Escape cancels.
 */
export function trackPointer({pointerId, viewport, onMove, onDrop, onEnd}) {
  let last = null, timer = null;
  const scroll = () => {
    const box = viewport.getBoundingClientRect(), edge = Math.min(32, box.height / 4);
    const speed = last.clientY < box.top + edge ? -1 : last.clientY > box.bottom - edge ? 1 : 0;
    if (!speed || !box.height) return;
    const before = viewport.scrollTop;
    viewport.scrollTop += speed * 14;
    if (viewport.scrollTop !== before) onMove(last);
  };
  const move = pointer => {
    if (pointer.pointerId !== pointerId) return;
    last = pointer;
    timer ??= setInterval(scroll, 30);
    onMove(pointer);
  };
  const finish = () => {
    clearInterval(timer);
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', drop);
    window.removeEventListener('pointercancel', finish); window.removeEventListener('keydown', key, true);
    onEnd();
  };
  const drop = pointer => {
    if (pointer.pointerId !== pointerId) return;
    if (last) onDrop();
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
