/** Inclusive edges of a cell range, whichever corner it was started from. */
export const rangeBox = range => ({
  top: Math.min(range.anchor.row, range.focus.row), bottom: Math.max(range.anchor.row, range.focus.row),
  left: Math.min(range.anchor.col, range.focus.col), right: Math.max(range.anchor.col, range.focus.col),
});

const DAY = 86_400_000;
const isoDay = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value ? time / DAY : NaN;
};
/**
 * Values that continue `source`. Two or more evenly spaced numbers or ISO dates continue their step;
 * anything else repeats. `backwards` fills upwards or to the left, nearest cell first.
 */
export function fillSeries(source, count, backwards = false) {
  const size = source.length;
  if (size > 1) for (const [read, write] of [
    [value => typeof value === 'number' ? value : NaN, value => Number(value.toPrecision(12))],
    [isoDay, value => new Date(value * DAY).toISOString().slice(0, 10)],
  ]) {
    const values = source.map(read), step = values[1] - values[0];
    if (!values.every(Number.isFinite)) continue;
    const tolerance = Math.max(...values.map(Math.abs)) * 1e-12;
    if (!values.every((value, index) => !index || Math.abs(value - values[index - 1] - step) <= tolerance)) break;
    return Array.from({length: count}, (_, index) => write(backwards ? values[0] - step * (index + 1) : values[size - 1] + step * (index + 1)));
  }
  return Array.from({length: count}, (_, index) => source[backwards ? size - 1 - index % size : index % size]);
}

/** The cells a drag to `cell` would fill. A fill extends along one axis, the one dragged furthest. */
export function fillArea(box, cell) {
  if (!cell) return null;
  const down = cell.row - box.bottom, up = box.top - cell.row, right = cell.col - box.right, left = box.left - cell.col;
  const furthest = Math.max(down, up, right, left);
  if (furthest <= 0) return null;
  if (furthest === down) return {...box, top: box.bottom + 1, bottom: cell.row, axis: 'row', backwards: false};
  if (furthest === up) return {...box, top: cell.row, bottom: box.top - 1, axis: 'row', backwards: true};
  if (furthest === right) return {...box, left: box.right + 1, right: cell.col, axis: 'col', backwards: false};
  return {...box, left: cell.col, right: box.left - 1, axis: 'col', backwards: true};
}
export const inBox = (box, row, col) => !!box && row >= box.top && row <= box.bottom && col >= box.left && col <= box.right;
