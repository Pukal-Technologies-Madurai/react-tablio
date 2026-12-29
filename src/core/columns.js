export function valueOf(row, column) {
  if (column.valueGetter) return column.valueGetter(row);
  const field = column.field ?? column.id;
  if (typeof field !== 'string' || !field.includes('.')) return row[field];
  // A literal dotted key wins; otherwise resolve a nested accessor without eval.
  if (Object.prototype.hasOwnProperty.call(row, field)) return row[field];
  return String(field).split('.').reduce((value, key) => value == null ? undefined : value[key], row);
}

// Typed tuples avoid collisions between numbers, strings, null and delimiter-containing keys.
function encodeValue(value) {
  if (value === undefined) return ['undefined'];
  if (value === null) return ['null'];
  if (value instanceof Date) {
    if (!Number.isFinite(value.getTime())) throw new TypeError('Invalid Date key');
    return ['date', value.toISOString()];
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return ['number', String(value)];
    return ['number', Object.is(value, -0) ? '-0' : String(value)];
  }
  if (typeof value === 'string' || typeof value === 'boolean') return [typeof value, value];
  if (typeof value === 'bigint') return ['bigint', String(value)];
  throw new TypeError('Group, pivot and set keys must be scalar values or Dates');
}
export const tupleKey = values => JSON.stringify(values.map(encodeValue));

export function columnIndex(columns) {
  const byId = new Map();
  for (const column of columns) {
    if (typeof column.id !== 'string' || !column.id) throw new TypeError('Column IDs must be nonempty strings');
    if (byId.has(column.id)) throw new Error(`Duplicate column ID: ${column.id}`);
    byId.set(column.id, column);
  }
  return byId;
}
export function requireColumn(byId, id) {
  const column = byId.get(id);
  if (!column) throw new Error(`Unknown column ID: ${id}`);
  return column;
}

export function checkRowId(id, ids) {
  if ((typeof id !== 'string' && typeof id !== 'number') || (typeof id === 'number' && !Number.isFinite(id))) throw new TypeError('Row IDs must be finite numbers or strings');
  if (ids.has(id)) throw new Error(`Duplicate row ID: ${id}`);
  ids.add(id);
}
