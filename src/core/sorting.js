import {valueOf} from './columns.js';

const searchValue = (row, column) => column.searchText ? column.searchText(row) : valueOf(row, column);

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
