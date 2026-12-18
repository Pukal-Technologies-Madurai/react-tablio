import {test} from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import {buildRowModel, valueOf} from '../src/core.js';

// The comparator used before 0.4.0, kept here as the reference ordering.
function referenceSort(rows, columns, sort) {
  const byId = new Map(columns.map(c => [c.id, c]));
  const rules = sort.filter(s => byId.has(s.id)).map(rule => ({...rule, column: byId.get(rule.id)}));
  return [...rows].sort((a, b) => {
    for (const rule of rules) {
      const column = rule.column, x = valueOf(a, column), y = valueOf(b, column);
      const missingX = x == null || (typeof x === 'number' && Number.isNaN(x));
      const missingY = y == null || (typeof y === 'number' && Number.isNaN(y));
      if (missingX || missingY) { if (missingX && missingY) continue; return missingX ? 1 : -1; }
      const n = column.compare ? column.compare(x, y)
        : x instanceof Date && y instanceof Date ? x.getTime() - y.getTime()
        : typeof x === 'number' && typeof y === 'number' ? x - y
        : String(x).localeCompare(String(y));
      if (n) return rule.direction === 'desc' ? -n : n;
    }
    return 0;
  });
}

// One value type per column (plus missing values): mixed types have no consistent order to compare against.
const missing = fc.constantFrom(null, undefined);
const text = fc.oneof(fc.constantFrom('a', 'B', 'b', 'é', 'Z', '10', '9', ''), missing);
const date = fc.oneof(fc.date({min: new Date(0), max: new Date(1e10), noInvalidDate: true}), missing);
const numeric = fc.oneof(fc.integer({min: -3, max: 3}), fc.constant(null), fc.constant(Number.NaN), fc.constant(-0));
const columns = [{id: 'a'}, {id: 'b'}, {id: 'c', compare: (x, y) => String(y).length - String(x).length}, {id: 'd'}];
const rule = fc.record({id: fc.constantFrom('a', 'b', 'c', 'd'), direction: fc.constantFrom('asc', 'desc')});

test('sorting matches the reference comparator, ties keep input order', () => {
  fc.assert(fc.property(
    fc.array(fc.record({a: text, b: numeric, c: text, d: date}), {maxLength: 60}), fc.array(rule, {maxLength: 3}),
    (data, sort) => {
      const rows = data.map((row, id) => ({id, ...row}));
      assert.deepEqual(buildRowModel(rows, columns, {sort}).map(r => r.id), referenceSort(rows, columns, sort).map(r => r.id));
    }), {numRuns: 400});
});

test('numeric fast path is stable and puts missing values last in both directions', () => {
  fc.assert(fc.property(fc.array(numeric, {maxLength: 80}), fc.constantFrom('asc', 'desc'), (values, direction) => {
    const rows = values.map((b, id) => ({id, b}));
    assert.deepEqual(buildRowModel(rows, columns, {sort: [{id: 'b', direction}]}).map(r => r.id),
      referenceSort(rows, columns, [{id: 'b', direction}]).map(r => r.id));
  }), {numRuns: 400});
});
