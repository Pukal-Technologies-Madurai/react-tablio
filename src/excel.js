import {valueOf} from './core.js';
import {parseEditorValue} from './values.js';

const MAX_ROWS = 1_048_576, MAX_COLUMNS = 16_384, MAX_TEXT = 32_767;
const DAY = 86_400_000, ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const encoder = new TextEncoder();
const isDateColumn = column => column.editor === 'date' || column.filterType === 'date';

// ---------------------------------------------------------------- ZIP container

const crcTable = /* @__PURE__ */ Array.from({length: 256}, (_, value) => {
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value >>> 0;
});
function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) crc = crcTable[(crc ^ bytes[i]) & 255] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function concat(parts) {
  const result = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {result.set(part, offset); offset += part.length;}
  return result;
}
/** Streams bytes through a (de)compressor and stops as soon as the output exceeds `limit`. */
async function pipe(transform, bytes, limit = Infinity) {
  const writer = transform.writable.getWriter(), reader = transform.readable.getReader();
  const written = writer.write(bytes).then(() => writer.close());
  written.catch(() => {}); // A failure also rejects the read below.
  const parts = [];
  let size = 0;
  for (;;) {
    const {done, value} = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      reader.cancel().catch(() => {});
      throw new RangeError('Workbook is too large when unpacked');
    }
    parts.push(value);
  }
  await written;
  return concat(parts);
}
function rawDeflate(Type) {
  // Older browsers lack the class or this format.
  try {return Type ? new Type('deflate-raw') : null;} catch {return null;}
}
async function zip(files) {
  const body = [], directory = [];
  let offset = 0;
  for (const [name, content] of files) {
    const nameBytes = encoder.encode(name), compressor = rawDeflate(globalThis.CompressionStream);
    // Without a compressor the file is stored uncompressed, which is still a valid workbook.
    const data = compressor ? await pipe(compressor, content) : content;
    const header = (signature, central) => {
      const view = new DataView(new ArrayBuffer(central ? 46 : 30)), at = central ? 2 : 0;
      view.setUint32(0, signature, true);
      if (central) view.setUint16(4, 20, true);
      view.setUint16(4 + at, 20, true); view.setUint16(6 + at, 0x800, true);
      view.setUint16(8 + at, compressor ? 8 : 0, true);
      view.setUint16(12 + at, 0x21, true); // 1980-01-01, so equal input gives equal output.
      view.setUint32(14 + at, crc32(content), true);
      view.setUint32(18 + at, data.length, true); view.setUint32(22 + at, content.length, true);
      view.setUint16(26 + at, nameBytes.length, true);
      if (central) view.setUint32(42, offset, true);
      return new Uint8Array(view.buffer);
    };
    body.push(header(0x04034b50, false), nameBytes, data);
    directory.push(header(0x02014b50, true), nameBytes);
    offset += 30 + nameBytes.length + data.length;
  }
  const directorySize = directory.reduce((sum, part) => sum + part.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, directorySize, true); end.setUint32(16, offset, true);
  return concat([...body, ...directory, new Uint8Array(end.buffer)]);
}
function openZip(bytes, maxBytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length >= 4 && view.getUint32(0) === 0xd0cf11e0) throw new Error('Old .xls and password-protected workbooks are not supported. Save the file as an unprotected .xlsx');
  let end = bytes.length - 22;
  const stop = Math.max(0, end - 65_535);
  while (end >= stop && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < stop) throw new Error('The file is not an .xlsx workbook');
  const entries = new Map(), count = view.getUint16(end + 10, true);
  let offset = view.getUint32(end + 16, true), remaining = maxBytes;
  if (offset === 0xffffffff) throw new Error('ZIP64 workbooks are not supported');
  for (let i = 0; i < count; i++) {
    if (offset + 46 > bytes.length || view.getUint32(offset, true) !== 0x02014b50) throw new Error('The workbook is damaged');
    const nameLength = view.getUint16(offset + 28, true);
    entries.set(new TextDecoder().decode(bytes.subarray(offset + 46, offset + 46 + nameLength)), {
      method: view.getUint16(offset + 10, true), size: view.getUint32(offset + 20, true), local: view.getUint32(offset + 42, true),
    });
    offset += 46 + nameLength + view.getUint16(offset + 30, true) + view.getUint16(offset + 32, true);
  }
  return async name => {
    const entry = entries.get(name);
    if (!entry) return null;
    if (entry.local + 30 > bytes.length) throw new Error('The workbook is damaged');
    const start = entry.local + 30 + view.getUint16(entry.local + 26, true) + view.getUint16(entry.local + 28, true);
    let data = bytes.subarray(start, start + entry.size);
    if (entry.method === 8) {
      const inflater = rawDeflate(globalThis.DecompressionStream);
      if (!inflater) throw new Error('This browser cannot unpack .xlsx files');
      data = await pipe(inflater, data, remaining);
    } else if (entry.method !== 0) throw new Error('The workbook uses an unsupported compression method');
    if (data.length > remaining) throw new RangeError('Workbook is too large when unpacked');
    remaining -= data.length;
    return new TextDecoder().decode(data);
  };
}

// ---------------------------------------------------------------- XML text

const entities = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'"};
const escapeXml = text => text
  // Excel reads _x0041_ as a character code, so literal text of that shape needs its own escape.
  .replace(/_(?=x[0-9A-Fa-f]{4}_)/g, '_x005F_')
  // eslint-disable-next-line no-control-regex
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  .replace(/\r/g, '&#13;');
const unescapeXml = text => text.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (all, hex, decimal, name) => {
  if (name) return entities[name] ?? all;
  const code = hex ? parseInt(hex, 16) : Number(decimal);
  return code <= 0x10ffff ? String.fromCodePoint(code) : '';
});
const attribute = (attributes, name) => {
  const match = new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`).exec(attributes ?? '');
  return match ? unescapeXml(match[1] ?? match[2]) : undefined;
};
/** Joins text runs, without the phonetic hints Excel stores beside East Asian text. */
const richText = xml => {
  let result = '';
  for (const match of xml.replace(/<(?:\w+:)?rPh\b[\s\S]*?<\/(?:\w+:)?rPh>/g, '').matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g)) result += match[1];
  return unescapeXml(result).replace(/_x([0-9A-Fa-f]{4})_/g, (_, code) => String.fromCharCode(parseInt(code, 16)));
};

// ---------------------------------------------------------------- Dates and references

// Excel dates have no time zone. Wall-clock fields go in and come out unchanged.
const serialFromUtc = time => {
  const serial = time / DAY + 25_569;
  return serial < 61 ? serial - 1 : serial; // Excel counts a 29 February 1900 that never existed.
};
function dateSerial(date) {
  const wall = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds());
  return serialFromUtc(wall);
}
function serialDate(serial, date1904) {
  const adjusted = date1904 ? serial + 1462 : serial < 60 ? serial + 1 : serial;
  const utc = new Date(Math.round((adjusted - 25_569) * DAY));
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate(), utc.getUTCHours(), utc.getUTCMinutes(), utc.getUTCSeconds(), utc.getUTCMilliseconds());
}
function columnName(index) {
  let name = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) name = String.fromCharCode(65 + (n - 1) % 26) + name;
  return name;
}
function parseReference(reference) {
  const match = /^([A-Z]{1,3})(\d{1,7})$/.exec(reference ?? '');
  if (!match) return null;
  let col = 0;
  for (const letter of match[1]) col = col * 26 + letter.charCodeAt(0) - 64;
  return {row: Number(match[2]) - 1, col: col - 1};
}
function isDateFormat(id, code) {
  if (code === undefined) return (id >= 14 && id <= 22) || (id >= 27 && id <= 36) || (id >= 45 && id <= 47) || (id >= 50 && id <= 58);
  // Quoted text, escaped characters and [conditions] can contain date letters. [h] is elapsed time.
  return /[ymdhs]/i.test(code.replace(/"[^"]*"|\\.|_.|\*./g, '').replace(/\[(?!h+\]|m+\]|s+\])[^\]]*\]/gi, ''));
}

// ---------------------------------------------------------------- Export

const xmlHead = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const relations = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const packageRelations = 'http://schemas.openxmlformats.org/package/2006/relationships';

/** Builds a one-sheet .xlsx workbook. Values keep their types: numbers, booleans, dates and text. */
export async function toXlsx(rows, columns, {sheetName = 'Sheet1', freezeHeader = true, autoFilter = true} = {}) {
  if (!columns.length) throw new Error('Export needs at least one column');
  if (rows.length + 1 > MAX_ROWS) throw new RangeError(`An Excel sheet holds at most ${MAX_ROWS - 1} rows and a header`);
  if (columns.length > MAX_COLUMNS) throw new RangeError(`An Excel sheet holds at most ${MAX_COLUMNS} columns`);
  if (!sheetName || sheetName.length > 31 || /[\\/?*[\]:]|^'|'$/.test(sheetName)) throw new Error('Sheet names need 1–31 characters without \\ / ? * [ ] : or outer apostrophes');
  const names = columns.map((_, index) => columnName(index));
  // Styles: 0 default, 1 header, 2 date, 3 date and time, then one per distinct column format.
  const formats = [];
  const styles = columns.map(column => {
    if (!column.excelFormat) return 0;
    if (!formats.includes(column.excelFormat)) formats.push(column.excelFormat);
    return 4 + formats.indexOf(column.excelFormat);
  });
  const text = (reference, value, style) => {
    if (value.length > MAX_TEXT) throw new RangeError(`Cell ${reference} has more than ${MAX_TEXT} characters, the Excel limit`);
    return `<c r="${reference}" t="inlineStr"${style ? ` s="${style}"` : ''}><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
  };
  const cell = (row, column, index, rowNumber) => {
    let value = valueOf(row, column);
    if (value == null || value === '') return '';
    const reference = names[index] + rowNumber, style = styles[index];
    if (typeof value === 'boolean') return `<c r="${reference}" t="b"${style ? ` s="${style}"` : ''}><v>${value ? 1 : 0}</v></c>`;
    let dateStyle = 0;
    if (value instanceof Date && Number.isFinite(value.getTime()) && value.getFullYear() >= 1900) {
      dateStyle = value.getHours() || value.getMinutes() || value.getSeconds() || value.getMilliseconds() ? 3 : 2;
      value = dateSerial(value);
    } else if (typeof value === 'string' && isDateColumn(column) && ISO_DATE.test(value) && value >= '1900' && Number.isFinite(Date.parse(value))) {
      dateStyle = 2; value = serialFromUtc(Date.parse(value));
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
      const id = style || dateStyle;
      return `<c r="${reference}"${id ? ` s="${id}"` : ''}><v>${value}</v></c>`;
    }
    // Text cells are never evaluated, so a value starting with "=" stays text.
    return text(reference, value instanceof Date ? 'Invalid date' : String(value), style);
  };
  const last = `${names.at(-1)}${rows.length + 1}`;
  const parts = [encoder.encode(`${xmlHead}<worksheet xmlns="${main}"><dimension ref="A1:${last}"/><sheetViews><sheetView workbookViewId="0">${
    freezeHeader ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' : ''}</sheetView></sheetViews><cols>${
    columns.map((column, index) => `<col min="${index + 1}" max="${index + 1}" width="${Math.min(255, Math.max(4, (column.width ?? 160) / 7)).toFixed(2)}" customWidth="1"/>`).join('')
  }</cols><sheetData><row r="1">${columns.map((column, index) => text(`${names[index]}1`, String(column.header ?? column.id), 1)).join('')}</row>`)];
  let chunk = '';
  for (let r = 0; r < rows.length; r++) {
    chunk += `<row r="${r + 2}">`;
    for (let c = 0; c < columns.length; c++) chunk += cell(rows[r], columns[c], c, r + 2);
    chunk += '</row>';
    // Encode in pieces so a large sheet never needs one giant string.
    if (chunk.length > 1_000_000) {parts.push(encoder.encode(chunk)); chunk = '';}
  }
  parts.push(encoder.encode(`${chunk}</sheetData>${autoFilter ? `<autoFilter ref="A1:${last}"/>` : ''}</worksheet>`));
  const xf = (format, extra = '') => `<xf numFmtId="${format}" fontId="0" fillId="0" borderId="0" xfId="0"${format ? ' applyNumberFormat="1"' : ''}${extra}/>`;
  const file = content => encoder.encode(xmlHead + content);
  return zip([
    ['[Content_Types].xml', file('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>')],
    ['_rels/.rels', file(`<Relationships xmlns="${packageRelations}"><Relationship Id="rId1" Type="${relations}/officeDocument" Target="xl/workbook.xml"/></Relationships>`)],
    ['xl/workbook.xml', file(`<workbook xmlns="${main}" xmlns:r="${relations}"><sheets><sheet name="${escapeXml(sheetName)}" sheetId="1" r:id="rId1"/></sheets>${
      autoFilter ? `<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${escapeXml(sheetName.replace(/'/g, "''"))}'!$A$1:$${names.at(-1)}$${rows.length + 1}</definedName></definedNames>` : ''}</workbook>`)],
    ['xl/_rels/workbook.xml.rels', file(`<Relationships xmlns="${packageRelations}"><Relationship Id="rId1" Type="${relations}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${relations}/styles" Target="styles.xml"/></Relationships>`)],
    ['xl/styles.xml', file(`<styleSheet xmlns="${main}"><numFmts count="${2 + formats.length}">${['yyyy\\-mm\\-dd', 'yyyy\\-mm\\-dd\\ hh:mm:ss', ...formats].map((code, index) => `<numFmt numFmtId="${164 + index}" formatCode="${escapeXml(code)}"/>`).join('')
    }</numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEEF2F7"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${4 + formats.length}">${
      xf(0)}<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>${xf(164)}${xf(165)}${formats.map((_, index) => xf(166 + index)).join('')
    }</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`)],
    ['xl/worksheets/sheet1.xml', concat(parts)],
  ]);
}

/** Builds the workbook and starts a browser download. */
export async function downloadXlsx(fileName, rows, columns, options) {
  const bytes = await toXlsx(rows, columns, options);
  const url = URL.createObjectURL(new Blob([bytes], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const link = document.createElement('a');
  link.href = url; link.download = /\.xlsx$/i.test(fileName) ? fileName : `${fileName}.xlsx`;
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// ---------------------------------------------------------------- Import

async function toBytes(data) {
  if (data instanceof Uint8Array) return data;
  if (typeof data?.arrayBuffer === 'function') return new Uint8Array(await data.arrayBuffer());
  if (Object.prototype.toString.call(data) === '[object ArrayBuffer]') return new Uint8Array(data);
  throw new TypeError('Pass a File, Blob, ArrayBuffer or Uint8Array');
}

/** Reads one sheet as typed values. Formula cells give the result Excel last saved. */
export async function readXlsx(data, {sheet = 0, maxBytes = 200_000_000, maxCells = 5_000_000} = {}) {
  const read = openZip(await toBytes(data), maxBytes);
  const workbook = await read('xl/workbook.xml');
  if (!workbook) throw new Error('The file is not an .xlsx workbook');
  const sheets = [...workbook.matchAll(/<(?:\w+:)?sheet\s([^>]*)>/g)].map(match => ({name: attribute(match[1], 'name'), id: attribute(match[1], '\\w+:id')}));
  const selected = typeof sheet === 'string' ? sheets.find(item => item.name === sheet) : sheets[sheet];
  if (!selected) throw new Error(`The workbook has no sheet ${typeof sheet === 'string' ? `"${sheet}"` : sheet + 1}`);
  const links = await read('xl/_rels/workbook.xml.rels') ?? '';
  const targets = new Map([...links.matchAll(/<(?:\w+:)?Relationship\s([^>]*)>/g)].map(match => [attribute(match[1], 'Id'), attribute(match[1], 'Target')]));
  const target = targets.get(selected.id) ?? '';
  const xml = await read(target.startsWith('/') ? target.slice(1) : `xl/${target}`);
  if (xml == null) throw new Error(`Sheet "${selected.name}" is not a readable worksheet`);
  const shared = [...(await read('xl/sharedStrings.xml') ?? '').matchAll(/<(?:\w+:)?si\b[^>]*?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?si>)/g)].map(match => richText(match[1] ?? ''));
  const styleXml = await read('xl/styles.xml') ?? '';
  const codes = new Map([...styleXml.matchAll(/<(?:\w+:)?numFmt\s([^>]*)>/g)].map(match => [Number(attribute(match[1], 'numFmtId')), attribute(match[1], 'formatCode')]));
  const cellFormats = /<(?:\w+:)?cellXfs\b[^>]*>([\s\S]*?)<\/(?:\w+:)?cellXfs>/.exec(styleXml)?.[1] ?? '';
  const dateStyles = [...cellFormats.matchAll(/<(?:\w+:)?xf\s([^>]*)>/g)].map(match => {
    const id = Number(attribute(match[1], 'numFmtId') ?? 0);
    return isDateFormat(id, codes.get(id));
  });
  const date1904 = ['1', 'true'].includes(attribute(/<(?:\w+:)?workbookPr\b([^>]*)>/.exec(workbook)?.[1], 'date1904'));
  const convert = (attributes, content) => {
    const type = attribute(attributes, 't') ?? 'n';
    if (type === 'inlineStr') return richText(content);
    const raw = /<(?:\w+:)?v(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?v>/.exec(content)?.[1];
    if (raw === undefined) return null;
    if (type === 's') return shared[Number(raw)] ?? null;
    if (type === 'b') return raw.trim() === '1';
    if (type === 'str' || type === 'e') return unescapeXml(raw);
    if (type === 'd') return new Date(raw);
    // A formula that was never calculated has an empty result, which is not zero.
    if (!raw.trim()) return null;
    const number = Number(raw);
    if (!Number.isFinite(number)) return unescapeXml(raw);
    return dateStyles[Number(attribute(attributes, 's') ?? 0)] ? serialDate(number, date1904) : number;
  };
  const rows = [];
  let row = -1, col = -1, cells = 0;
  for (const match of xml.matchAll(/<(?:\w+:)?row\b([^>]*)>|<(?:\w+:)?c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g)) {
    if (match[1] !== undefined) {row = Number(attribute(match[1], 'r') ?? row + 2) - 1; col = -1; continue;}
    // References are optional; without one a cell follows its neighbour.
    const position = parseReference(attribute(match[2], 'r')) ?? {row: Math.max(0, row), col: col + 1};
    ({row, col} = position);
    if (!(row >= 0 && row < MAX_ROWS && col < MAX_COLUMNS)) throw new Error('The workbook is damaged');
    const value = convert(match[2], match[3] ?? '');
    if (value === null) continue;
    while (rows.length <= row) rows.push([]);
    const cellsInRow = rows[row];
    cells += Math.max(0, col + 1 - cellsInRow.length);
    if (cells > maxCells) throw new RangeError(`The sheet has more than ${maxCells} cells`);
    while (cellsInRow.length < col) cellsInRow.push(null);
    cellsInRow[col] = value;
  }
  return {sheetNames: sheets.map(item => item.name), sheetName: selected.name, rows};
}

const pad = value => String(value).padStart(2, '0');
const isoDate = date => `${String(date.getFullYear()).padStart(4, '0')}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const headerKey = value => String(value ?? '').trim().toLocaleLowerCase();
const FORBIDDEN = new Set(['__proto__', 'constructor', 'prototype']);
function assign(record, column, value) {
  if (column.valueSetter) return column.valueSetter({row: record, value});
  const field = String(column.field ?? column.id), keys = field.split('.');
  if (keys.some(key => FORBIDDEN.has(key))) throw new Error(`Column ${column.id} cannot be imported`);
  const next = {...record};
  let parent = next;
  for (const key of keys.slice(0, -1)) parent = parent[key] = {...parent[key]};
  parent[keys.at(-1)] = value;
  return next;
}

/**
 * Matches sheet headers to grid columns, then parses and validates each value like a cell edit.
 * Rows with problems are reported instead of returned, so nothing invalid is imported silently.
 */
export function rowsFromSheet(sheetRows, columns, {headerRow = 0, createRow = record => record} = {}) {
  const headers = sheetRows[headerRow] ?? [], used = new Set(), unmatchedHeaders = [], mapping = [];
  headers.forEach((header, index) => {
    const key = headerKey(header);
    if (!key) return;
    const column = columns.find(item => !used.has(item.id) && headerKey(item.header ?? item.id) === key)
      ?? columns.find(item => !used.has(item.id) && headerKey(item.id) === key);
    if (column) {used.add(column.id); mapping.push({column, index});} else unmatchedHeaders.push(String(header));
  });
  const rows = [], errors = [];
  for (let r = headerRow + 1; r < sheetRows.length; r++) {
    const cells = sheetRows[r];
    if (!mapping.some(({index}) => cells[index] != null && cells[index] !== '')) continue;
    let record = {}, failed = false;
    for (const {column, index} of mapping) {
      try {
        let value = cells[index] ?? null;
        if (value instanceof Date) value = isDateColumn(column) || column.parse ? isoDate(value) : value;
        // Values Excel already typed correctly skip text parsing.
        const native = {number: 'number', checkbox: 'boolean'}[column.editor];
        if (value !== null && (column.parse || column.editor === 'select' || (native && typeof value !== native))) value = parseEditorValue(column, String(value), record);
        else if (column.editor === 'text' && value !== null) value = String(value);
        const message = column.validate?.(value, record);
        if (message) throw new Error(message);
        record = assign(record, column, value);
      } catch (cause) {
        failed = true;
        errors.push({row: r + 1, columnId: column.id, value: cells[index] ?? null, message: cause instanceof Error ? cause.message : String(cause)});
      }
    }
    if (!failed) rows.push(createRow(record, rows.length));
  }
  return {rows, errors, unmatchedHeaders, missingColumns: columns.filter(column => !used.has(column.id)).map(column => column.id)};
}
