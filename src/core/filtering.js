import {columnIndex, requireColumn, tupleKey, valueOf} from './columns.js';

const comparisonNames = new Set(['equals', 'notEqual', 'lessThan', 'lessThanOrEqual', 'greaterThan', 'greaterThanOrEqual', 'between']);
const blank = value => value == null || value === '';

function dateValue(value) {
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
  // Restrict string parsing to ISO dates/timestamps, rather than browser-dependent locale strings.
  if (typeof value !== 'string') return NaN;
  const match = /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2}))?$/.exec(value);
  if (!match) return NaN;
  const dateOnly = Date.parse(match[1]);
  if (!Number.isFinite(dateOnly) || new Date(dateOnly).toISOString().slice(0, 10) !== match[1]) return NaN;
  if (match[2] && (Number(match[2]) > 23 || Number(match[3]) > 59 || Number(match[4] ?? 0) > 59)) return NaN;
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return NaN;
  return timestamp;
}
function compare(value, expected, upper, operator) {
  switch (operator) {
    case 'equals': return value === expected;
    case 'notEqual': return value !== expected;
    case 'lessThan': return value < expected;
    case 'lessThanOrEqual': return value <= expected;
    case 'greaterThan': return value > expected;
    case 'greaterThanOrEqual': return value >= expected;
    case 'between': return value >= expected && value <= upper;
    default: throw new Error(`Unsupported comparison: ${operator}`);
  }
}

/** Compile once per model change. Predicates do not parse filter configuration per row. */
export function compileFilter(expression, columns) {
  const byId = columnIndex(columns);
  const compile = model => {
    if (model == null) return () => true;
    if (typeof model !== 'object') throw new TypeError('Filter expression must be an object');
    if (model.type === 'and' || model.type === 'or') {
      if (!Array.isArray(model.conditions)) throw new TypeError('Filter conditions must be an array');
      const predicates = model.conditions.map(compile);
      return model.type === 'and'
        ? row => predicates.every(predicate => predicate(row))
        : row => predicates.some(predicate => predicate(row));
    }
    if (model.type === 'not') {
      if (!model.condition) throw new TypeError('Not filter requires a condition');
      const predicate = compile(model.condition);
      return row => !predicate(row);
    }
    const column = requireColumn(byId, model.columnId);
    const get = row => valueOf(row, column);
    if (!['text', 'number', 'date', 'set'].includes(model.type)) throw new Error(`Unsupported filter type: ${model.type}`);
    if (model.operator === 'blank') return row => blank(get(row));
    if (model.operator === 'notBlank') return row => !blank(get(row));
    if (model.type === 'set') {
      if (!Array.isArray(model.values)) throw new TypeError('Set filter requires values');
      if (model.operator !== 'in' && model.operator !== 'notIn') throw new Error('Set filter operator must be in or notIn');
      const allowed = new Set(model.values.map(value => tupleKey([value])));
      return row => {
        const included = allowed.has(tupleKey([get(row)]));
        return model.operator === 'in' ? included : !included;
      };
    }
    if (model.type === 'text') {
      const operators = new Set(['contains', 'notContains', 'equals', 'notEqual', 'startsWith', 'endsWith']);
      if (!operators.has(model.operator)) throw new Error(`Unsupported text operator: ${model.operator}`);
      if (typeof model.value !== 'string') throw new TypeError('Text filter value must be a string');
      const normalize = text => model.caseSensitive ? String(text) : String(text).toLocaleLowerCase();
      const expected = normalize(model.value);
      return row => {
        const raw = get(row);
        if (raw == null) return false;
        const value = normalize(raw);
        switch (model.operator) {
          case 'contains': return value.includes(expected);
          case 'notContains': return !value.includes(expected);
          case 'equals': return value === expected;
          case 'notEqual': return value !== expected;
          case 'startsWith': return value.startsWith(expected);
          case 'endsWith': return value.endsWith(expected);
        }
      };
    }
    if (!comparisonNames.has(model.operator)) throw new Error(`Unsupported ${model.type} operator: ${model.operator}`);
    const convert = model.type === 'date' ? dateValue : value => typeof value === 'number' ? value : NaN;
    const expected = convert(model.value), upper = convert(model.valueTo);
    if (!Number.isFinite(expected) || (model.operator === 'between' && (!Number.isFinite(upper) || upper < expected))) throw new TypeError('Filter comparison requires a valid ordered range/value');
    return row => {
      const value = convert(get(row));
      return Number.isFinite(value) && compare(value, expected, upper, model.operator);
    };
  };
  return compile(expression);
}
export function filterRows(rows, columns, expression) {
  return expression == null ? rows : rows.filter(compileFilter(expression, columns));
}
