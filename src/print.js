import {valueOf} from './core.js';

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => `&#${character.charCodeAt(0)};`);
const PAPER = new Set(['A3', 'A4', 'A5', 'letter', 'legal']);
const cssName = name => name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
const UNITLESS = new Set(['fontWeight', 'opacity', 'lineHeight']);
function inlineStyle(style = {}) {
  return Object.entries(style).filter(([, value]) => value != null && value !== '')
    .map(([name, value]) => `${cssName(name)}:${typeof value === 'number' && value && !UNITLESS.has(name) ? `${value}px` : value}`).join(';');
}

/** A complete, self-contained HTML document with every row, ready to print. */
export function toPrintHtml(rows, columns, {title = '', subtitle = '', pageSize = 'A4', orientation = 'portrait', getCellFormat, maxRows = 5000, lang = 'en', dir = 'auto'} = {}) {
  if (!PAPER.has(pageSize)) throw new Error(`Page size must be one of ${[...PAPER].join(', ')}`);
  if (!['portrait', 'landscape'].includes(orientation)) throw new Error('Orientation must be portrait or landscape');
  if (rows.length > maxRows) throw new RangeError(`Printing is limited to ${maxRows} rows. Filter the data or raise maxRows`);
  const numeric = columns.map(column => rows.length > 0 && rows.slice(0, 50).every(row => {const value = valueOf(row, column); return value == null || typeof value === 'number';}));
  const cell = (row, column, index) => {
    const value = valueOf(row, column);
    let shown = column.format ? column.format(value, row) : value;
    // A format function may return a React element, which has no plain-text form.
    if (shown !== null && typeof shown === 'object' && !(shown instanceof Date)) shown = value;
    if (shown instanceof Date) shown = Number.isFinite(shown.getTime()) ? shown.toLocaleString() : '';
    const style = inlineStyle(getCellFormat?.({row, columnId: column.id, value})?.style);
    return `<td${numeric[index] ? ' class="n"' : ''}${style ? ` style="${escapeHtml(style)}"` : ''}>${escapeHtml(shown)}</td>`;
  };
  return `<!DOCTYPE html><html lang="${escapeHtml(lang)}" dir="${escapeHtml(dir)}"><head><meta charset="utf-8"><title>${escapeHtml(title || 'Table')}</title><style>
@page{size:${pageSize} ${orientation};margin:14mm 12mm;@bottom-right{content:counter(page) " / " counter(pages);font:9px system-ui,sans-serif}}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font:11px/1.4 system-ui,sans-serif;color:#17212f;background:#fff}
h1{font-size:16px;margin:0 0 2px}p{margin:0 0 10px;color:#4a5668}
table{width:100%;border-collapse:collapse}
thead{display:table-header-group}tr{break-inside:avoid}
th,td{border:1px solid #c9d1dc;padding:4px 6px;text-align:start;vertical-align:top;overflow-wrap:anywhere}
th{background:#eef2f7;font-weight:600}.n{text-align:end;font-variant-numeric:tabular-nums}
</style></head><body>${title ? `<h1>${escapeHtml(title)}</h1>` : ''}${subtitle ? `<p>${escapeHtml(subtitle)}</p>` : ''}<table><thead><tr>${
    columns.map((column, index) => `<th scope="col"${numeric[index] ? ' class="n"' : ''}>${escapeHtml(column.header ?? column.id)}</th>`).join('')
  }</tr></thead><tbody>${rows.map(row => `<tr>${columns.map((column, index) => cell(row, column, index)).join('')}</tr>`).join('')}</tbody></table></body></html>`;
}

/**
 * Opens the browser's print dialog, where people can print or choose "Save as PDF".
 * Using the browser keeps every script and font working and adds no PDF library.
 */
export function printRows(rows, columns, options) {
  const html = toPrintHtml(rows, columns, options);
  return new Promise((resolve, reject) => {
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true'); frame.tabIndex = -1;
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    const finish = () => {frame.remove(); resolve();};
    frame.onload = () => {
      const view = frame.contentWindow;
      // Removing the frame inside its own event can cancel the print job in some browsers.
      view.addEventListener('afterprint', () => setTimeout(finish, 0), {once: true});
      try {view.focus(); view.print();} catch (cause) {frame.remove(); reject(cause);}
    };
    frame.srcdoc = html;
    document.body.append(frame);
  });
}
