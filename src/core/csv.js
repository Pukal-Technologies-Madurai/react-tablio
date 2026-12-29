import {valueOf} from './columns.js';

export function toCsv(rows, columns, {protectFormulas = true} = {}) {
  const escape = v => { let s = String(v ?? ''); if (protectFormulas && /^(?:[\t\r\n]|\s*[=+\-@])/.test(s)) s = "'" + s; return '"' + s.replaceAll('"', '""') + '"'; };
  return [columns.map(c => escape(c.header ?? c.id)).join(','), ...rows.map(row => columns.map(c => escape(valueOf(row, c))).join(','))].join('\r\n');
}
