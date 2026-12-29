/** Explicit transactions: duplicate IDs fail rather than silently losing rows. */
export function applyTransaction(rows, getRowId, {add = [], update = [], remove = []}) {
  const data = new Map();
  for (const row of rows) { const id = getRowId(row); if (data.has(id)) throw new Error(`Duplicate row ID: ${id}`); data.set(id, row); }
  for (const id of remove) data.delete(id);
  for (const row of update) { const id = getRowId(row); if (!data.has(id)) throw new Error(`Unknown update ID: ${id}`); data.set(id, row); }
  for (const row of add) { const id = getRowId(row); if (data.has(id)) throw new Error(`Duplicate row ID: ${id}`); data.set(id, row); }
  return [...data.values()];
}
