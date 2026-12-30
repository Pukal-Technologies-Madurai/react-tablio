/**
 * Explicit transactions: duplicate and unknown IDs fail rather than silently losing rows.
 * Order: remove, update, patch, upsert, add. Input rows are never changed.
 */
export function applyTransaction(rows, getRowId, {add = [], addIndex, update = [], patch = [], upsert = [], remove = []}) {
  const data = new Map();
  for (const row of rows) { const id = getRowId(row); if (data.has(id)) throw new Error(`Duplicate row ID: ${id}`); data.set(id, row); }
  for (const id of remove) data.delete(id);
  for (const row of update) { const id = getRowId(row); if (!data.has(id)) throw new Error(`Unknown update ID: ${id}`); data.set(id, row); }
  for (const {id, changes} of patch) { if (!data.has(id)) throw new Error(`Unknown patch ID: ${id}`); data.set(id, {...data.get(id), ...changes}); }
  for (const row of upsert) data.set(getRowId(row), row);
  if (addIndex !== undefined && (!Number.isInteger(addIndex) || addIndex < 0)) throw new RangeError('addIndex must be a nonnegative integer');
  const added = new Set();
  for (const row of add) { const id = getRowId(row); if (data.has(id) || added.has(id)) throw new Error(`Duplicate row ID: ${id}`); added.add(id); }
  const result = [...data.values()];
  if (addIndex === undefined || addIndex >= result.length) return result.concat(add);
  return [...result.slice(0, addIndex), ...add, ...result.slice(addIndex)];
}

/**
 * Joins transactions, oldest first, into one with the same outcome, so a burst of messages costs one update.
 * Late changes to a removed row are dropped. `addIndex` has no meaning across transactions and is not kept.
 */
export function mergeTransactions(transactions, getRowId) {
  const states = new Map(); // row ID → {removed, kind, value}
  const put = (id, kind, value, removed = states.get(id)?.removed) => states.set(id, {kind, value, removed});
  for (const {add = [], update = [], patch = [], upsert = [], remove = []} of transactions) {
    for (const id of remove) {
      const state = states.get(id);
      if (state?.kind === 'add' && !state.removed) states.delete(id);
      else put(id, undefined, undefined, true);
    }
    for (const row of update) {
      const id = getRowId(row), state = states.get(id);
      if (state?.removed && !state.kind) continue;
      put(id, state?.kind === 'add' || state?.kind === 'upsert' ? state.kind : 'update', row);
    }
    for (const {id, changes} of patch) {
      const state = states.get(id);
      if (state?.removed && !state.kind) continue;
      put(id, state?.kind ?? 'patch', {...state?.value, ...changes});
    }
    for (const row of upsert) {
      const id = getRowId(row), state = states.get(id);
      put(id, state?.kind === 'add' ? 'add' : state?.kind && state.kind !== 'upsert' ? 'update' : 'upsert', row);
    }
    for (const row of add) {
      const id = getRowId(row), state = states.get(id);
      put(id, state?.kind === 'update' || state?.kind === 'patch' ? 'update' : 'add', row);
    }
  }
  const result = {add: [], update: [], patch: [], upsert: [], remove: []};
  for (const [id, {kind, value, removed}] of states) {
    if (removed) result.remove.push(id);
    if (kind) result[kind].push(kind === 'patch' ? {id, changes: value} : value);
  }
  return result;
}
