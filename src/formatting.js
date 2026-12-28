import {valueOf} from './core.js';
import {compileFilter} from './models.js';

function parseHex(color) {
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color);
  if (!match) throw new Error(`Color scales need hex colors such as #ffeb84, not ${color}`);
  const full = match[1].length === 3 ? [...match[1]].map(digit => digit + digit).join('') : match[1];
  return [0, 2, 4].map(at => parseInt(full.slice(at, at + 2), 16));
}
const hex = channels => `#${channels.map(value => Math.round(value).toString(16).padStart(2, '0')).join('')}`;
/** Black or white, whichever contrasts more with the background (WCAG relative luminance). */
function textColor(channels) {
  const [r, g, b] = channels.map(value => {const c = value / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;});
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#000000' : '#ffffff';
}
function compileScale(rule, column, rows) {
  const colors = rule.colors.map(parseHex);
  if (colors.length < 2) throw new Error('Color scales need at least two colors');
  let min = Infinity, max = -Infinity;
  if (rule.min === undefined || rule.max === undefined) for (const row of rows) {
    const value = valueOf(row, column);
    if (typeof value === 'number' && Number.isFinite(value)) {min = Math.min(min, value); max = Math.max(max, value);}
  }
  min = rule.min ?? min; max = rule.max ?? max;
  return value => {
    if (typeof value !== 'number' || !Number.isFinite(value) || !(max >= min)) return undefined;
    const position = max === min ? 0 : Math.max(0, Math.min(1, (value - min) / (max - min))) * (colors.length - 1);
    const index = Math.min(colors.length - 2, Math.floor(position));
    const mixed = colors[index].map((channel, i) => channel + (colors[index + 1][i] - channel) * (position - index));
    return {style: {backgroundColor: hex(mixed), color: textColor(mixed)}};
  };
}
function merge(formats) {
  let result;
  for (const format of formats) {
    if (!format) continue;
    result = result ? {...result, ...format, style: {...result.style, ...format.style},
      className: [result.className, format.className].filter(Boolean).join(' ') || undefined} : format;
  }
  return result;
}

/** Compiles rules once, for the grid's `getCellFormat` prop. When rules overlap, later ones win. */
export function createConditionalFormat(rules, columns, rows = []) {
  const byId = new Map(columns.map(column => [column.id, column]));
  const compiled = rules.map(rule => {
    const ids = rule.columnId === undefined ? null : new Set([].concat(rule.columnId));
    for (const id of ids ?? []) if (!byId.has(id)) throw new Error(`Unknown column ID: ${id}`);
    if (rule.type === 'scale') {
      if (!ids) throw new Error('Color scales need a columnId');
      const scales = new Map([...ids].map(id => [id, compileScale(rule, byId.get(id), rows)]));
      return cell => scales.get(cell.columnId)?.(cell.value);
    }
    const format = {style: rule.style, className: rule.className, title: rule.title};
    const matches = typeof rule.when === 'function' ? cell => rule.when(cell.value, cell.row)
      : (test => cell => test(cell.row))(compileFilter(rule.when, columns));
    return cell => (!ids || ids.has(cell.columnId)) && matches(cell) ? format : undefined;
  });
  return cell => merge(compiled.map(rule => rule(cell)));
}

/** Combines several getCellFormat functions, such as conditional formatting and batch-edit markers. */
export const combineFormats = (...formats) => cell => merge(formats.map(format => format?.(cell)));
