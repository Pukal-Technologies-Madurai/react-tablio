export function assertUniqueRowIds(rows, getRowId) {
  const ids = new Set();
  for (const row of rows) {
    const id = getRowId(row);
    if (!['string', 'number'].includes(typeof id) || (typeof id === 'number' && !Number.isFinite(id))) throw new TypeError('Row IDs must be strings or finite numbers');
    if (ids.has(id)) throw new Error(`Duplicate row ID: ${id}`);
    ids.add(id);
  }
}
