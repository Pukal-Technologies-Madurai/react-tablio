import {columnIndex, requireColumn} from './columns.js';

/** Apply only persisted presentation state; executable column callbacks stay intact. */
export function applyColumnState(columns, state) {
  const byId = columnIndex(columns), seen = new Set(), ordered = [];
  if (!Array.isArray(state)) throw new TypeError('Column state must be an array');
  for (const item of state) {
    const column = requireColumn(byId, item.id);
    if (seen.has(item.id)) throw new Error(`Duplicate column state ID: ${item.id}`);
    seen.add(item.id);
    if (item.width !== undefined && (!Number.isFinite(item.width) || item.width < 48)) throw new RangeError('Column width must be at least 48');
    if (item.hidden !== undefined && typeof item.hidden !== 'boolean') throw new TypeError('Column hidden state must be boolean');
    if (item.pinned !== undefined && item.pinned !== null && item.pinned !== 'left' && item.pinned !== 'right') throw new TypeError('Column pin must be left, right or null');
    const next = {...column};
    for (const key of ['width', 'hidden', 'pinned']) if (Object.hasOwn(item, key)) next[key] = item[key];
    ordered.push(next);
  }
  for (const column of columns) if (!seen.has(column.id)) ordered.push({...column});
  return ordered;
}
export function getColumnState(columns) {
  columnIndex(columns);
  return columns.map(({id, width, hidden = false, pinned = null}) => ({id, ...(width === undefined ? {} : {width}), hidden, pinned}));
}
