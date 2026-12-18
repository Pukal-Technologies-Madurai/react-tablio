/** Fixed-height window. Only visible rows plus overscan are mounted. */
const searchValue = (row, column) => column.searchText ? column.searchText(row) : valueOf(row, column);
export function windowRange(count, offset, viewport, size, overscan = 4) {
  if (![count, offset, viewport, size, overscan].every(Number.isFinite) || size <= 0 || count < 0 || viewport < 0 || overscan < 0) throw new RangeError('Invalid window geometry');
  const start = Math.max(0, Math.min(count, Math.floor(Math.max(0, offset) / size) - Math.floor(overscan)));
  return {start, end: Math.max(start, Math.min(count, Math.ceil((Math.max(0, offset) + viewport) / size) + Math.floor(overscan)))};
}
export function valueOf(row, column) {
  if (column.valueGetter) return column.valueGetter(row);
  const field = column.field ?? column.id;
  if (typeof field !== 'string' || !field.includes('.')) return row[field];
  // A literal dotted key wins; otherwise resolve a nested accessor without eval.
  if (Object.prototype.hasOwnProperty.call(row, field)) return row[field];
  return String(field).split('.').reduce((value, key) => value == null ? undefined : value[key], row);
}
/** Pure, stable multi-sort. Filters and comparators are application supplied. */
export function buildRowModel(rows, columns, {sort = [], filters = {}, query = ''} = {}) {
  const byId = new Map(columns.map(c => [c.id, c]));
  const predicates = Object.entries(filters).filter(([id, fn]) => byId.has(id) && typeof fn === 'function');
  const q = query.trim().toLocaleLowerCase();
  let result = !q && !predicates.length ? rows : rows.filter(row => predicates.every(([id, fn]) => fn(valueOf(row, byId.get(id)), row)) && (!q || columns.some(c => String(searchValue(row, c) ?? '').toLocaleLowerCase().includes(q))));
  const rules = sort.filter(s => byId.has(s.id)).map(rule => ({...rule, column: byId.get(rule.id)}));
  return rules.length ? sortRows(result, rules) : result;
}
const isMissing = v => v == null || (typeof v === 'number' && Number.isNaN(v));
let collator;
/**
 * Stable multi-sort. Each key is read once (decorate-sort-undecorate) instead of twice per comparison,
 * and a single numeric column sorts on a Float64Array. Missing values stay last in both directions.
 */
function sortRows(rows, rules) {
  const n = rows.length;
  collator ??= new Intl.Collator();
  const keys = rules.map(({column}) => {
    const values = new Array(n);
    for (let i = 0; i < n; i++) values[i] = valueOf(rows[i], column);
    return values;
  });
  if (rules.length === 1 && !rules[0].column.compare) {
    const values = keys[0];
    let numeric = true;
    for (let i = 0; i < n && numeric; i++) numeric = typeof values[i] === 'number' || values[i] == null;
    if (numeric) {
      const present = [], missing = [], numbers = new Float64Array(n);
      for (let i = 0; i < n; i++) if (isMissing(values[i])) missing.push(i); else {numbers[i] = values[i]; present.push(i);}
      const sign = rules[0].direction === 'desc' ? -1 : 1;
      present.sort((a, b) => (numbers[a] - numbers[b]) * sign || a - b);
      const out = new Array(n);
      let k = 0;
      for (const i of present) out[k++] = rows[i];
      for (const i of missing) out[k++] = rows[i];
      return out;
    }
  }
  const signs = rules.map(rule => rule.direction === 'desc' ? -1 : 1);
  const order = new Array(n);
  for (let i = 0; i < n; i++) order[i] = i;
  order.sort((a, b) => {
    for (let r = 0; r < rules.length; r++) {
      const column = rules[r].column, x = keys[r][a], y = keys[r][b];
      const missingX = isMissing(x), missingY = isMissing(y);
      if (missingX || missingY) { if (missingX && missingY) continue; return missingX ? 1 : -1; }
      const result = column.compare ? column.compare(x, y)
        : x instanceof Date && y instanceof Date ? x.getTime() - y.getTime()
        : typeof x === 'number' && typeof y === 'number' ? x - y
        : collator.compare(String(x), String(y));
      if (result) return result * signs[r];
    }
    return a - b;
  });
  const out = new Array(n);
  for (let i = 0; i < n; i++) out[i] = rows[order[i]];
  return out;
}
/** Explicit transactions: duplicate IDs fail rather than silently losing rows. */
export function applyTransaction(rows, getRowId, {add = [], update = [], remove = []}) {
  const data = new Map();
  for (const row of rows) { const id = getRowId(row); if (data.has(id)) throw new Error(`Duplicate row ID: ${id}`); data.set(id, row); }
  for (const id of remove) data.delete(id);
  for (const row of update) { const id = getRowId(row); if (!data.has(id)) throw new Error(`Unknown update ID: ${id}`); data.set(id, row); }
  for (const row of add) { const id = getRowId(row); if (data.has(id)) throw new Error(`Duplicate row ID: ${id}`); data.set(id, row); }
  return [...data.values()];
}
export function toCsv(rows, columns, {protectFormulas = true} = {}) {
  const escape = v => { let s = String(v ?? ''); if (protectFormulas && /^(?:[\t\r\n]|\s*[=+\-@])/.test(s)) s = "'" + s; return '"' + s.replaceAll('"', '""') + '"'; };
  return [columns.map(c => escape(c.header ?? c.id)).join(','), ...rows.map(row => columns.map(c => escape(valueOf(row, c))).join(','))].join('\r\n');
}
/** Compensated sum avoids avoidable accumulation error; ignores nonfinite input. */
export function aggregate(values) {
  let sum = 0, correction = 0, count = 0, min = Infinity, max = -Infinity;
  for (const v of values) if (typeof v === 'number' && Number.isFinite(v)) { const y = v - correction, t = sum + y; correction = (t - sum) - y; sum = t; count++; min = Math.min(min, v); max = Math.max(max, v); }
  return {count, sum, min: count ? min : null, max: count ? max : null, mean: count ? sum / count : null};
}
