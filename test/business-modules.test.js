import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deflateRawSync} from 'node:zlib';
import {toXlsx, readXlsx, rowsFromSheet} from '../src/excel.js';
import {toPrintHtml} from '../src/print.js';
import {createConditionalFormat, combineFormats} from '../src/formatting.js';
import {createThemeCss, themeVariables} from '../src/themes.js';
import {fillSeries, fillArea} from '../src/selection.js';
import {moveRow} from '../src/drag.js';

/** Minimal ZIP writer, so reading is tested against files our own writer did not produce. */
function makeZip(files) {
  const body = [], directory = []; let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const data = deflateRawSync(Buffer.from(text)), local = Buffer.alloc(30), central = Buffer.alloc(46), size = Buffer.byteLength(text);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(8, 8); local.writeUInt32LE(data.length, 18); local.writeUInt32LE(size, 22); local.writeUInt16LE(name.length, 26);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(8, 10); central.writeUInt32LE(data.length, 20); central.writeUInt32LE(size, 24); central.writeUInt16LE(name.length, 28); central.writeUInt32LE(offset, 42);
    body.push(local, Buffer.from(name), data); directory.push(central, Buffer.from(name)); offset += 30 + name.length + data.length;
  }
  const end = Buffer.alloc(22), count = Object.keys(files).length;
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(count, 8); end.writeUInt16LE(count, 10);
  end.writeUInt32LE(directory.reduce((sum, part) => sum + part.length, 0), 12); end.writeUInt32LE(offset, 16);
  return new Uint8Array(Buffer.concat([...body, ...directory, end]));
}
const book = (sheet, extra = {}) => makeZip({
  'xl/workbook.xml': '<workbook><sheets><sheet name="Data &amp; more" sheetId="1" r:id="rId1"/><sheet name="Other" sheetId="2" r:id="rId2"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="/xl/worksheets/sheet2.xml"/></Relationships>',
  'xl/worksheets/sheet1.xml': sheet, 'xl/worksheets/sheet2.xml': '<worksheet><sheetData><row><c><v>7</v></c><c/><c><v>9</v></c></row></sheetData></worksheet>', ...extra,
});

test('a workbook round trip keeps value types and awkward text', async () => {
  const columns = [{id: 'text'}, {id: 'n', header: 'N <&"'}, {id: 'b'}, {id: 'when'}, {id: 'due', editor: 'date'}, {id: 'gap'}, {id: 'last'}];
  const awkward = ['=1+1', ' <a> & "b"\tடேப்லியோ ₹ 😀 ', 'line\r\nbreak', '_x0041_', 'nul\u0000l'];
  const rows = awkward.map((text, index) => ({text, n: index - 1.25, b: index % 2 === 0, when: new Date(2026, 0, 31, 13, 5, 9), due: '1900-01-01', gap: null, last: 1e-7}));
  rows[1].due = '1900-03-01'; rows[2].due = '2024-02-29'; rows[3].due = '1900-02-28';
  const {rows: result, sheetName} = await readXlsx(await toXlsx(rows, columns, {sheetName: "Raj's"}));
  assert.equal(sheetName, "Raj's");
  assert.deepEqual(result[0], ['text', 'N <&"', 'b', 'when', 'due', 'gap', 'last']);
  assert.deepEqual(result.slice(1).map(row => row[0]), [...awkward.slice(0, 4), 'null']);
  assert.deepEqual(result[1].slice(1, 4), [-1.25, true, new Date(2026, 0, 31, 13, 5, 9)]);
  assert.equal(result[1][5], null); assert.equal(result[1][6], 1e-7);
  assert.deepEqual(result.slice(1, 5).map(row => row[4]), [new Date(1900, 0, 1), new Date(1900, 2, 1), new Date(2024, 1, 29), new Date(1900, 1, 28)]);
});

test('workbook limits and invalid names fail before anything is written', async () => {
  await assert.rejects(toXlsx([], []), /column/);
  await assert.rejects(toXlsx([], [{id: 'a'}], {sheetName: 'a/b'}), /Sheet names/);
  await assert.rejects(toXlsx([{a: 'x'.repeat(32768)}], [{id: 'a'}]), /A2.*Excel limit/);
  await assert.rejects(toXlsx({length: 1048576}, [{id: 'a'}]), /at most/);
});

test('reading supports shared strings, formulas, styles, prefixes and missing references', async () => {
  const sheet = `<x:worksheet><x:cols><x:col min="1"/></x:cols><x:sheetData><x:row r="2"><x:c r="B2" t="s"><x:v>1</x:v></x:c><x:c r="D2" t="str"><x:f>A1</x:f><x:v>a&amp;b</x:v></x:c></x:row>
    <x:row r="3"><x:c r="A3" s="1"><x:v>46054</x:v></x:c><x:c r="B3" s="2"><x:v>5</x:v></x:c><x:c r="C3" t="b"><x:v>0</x:v></x:c><x:c r="D3" t="e"><x:v>#N/A</x:v></x:c><x:c r="E3"><x:f>1+1</x:f><x:v></x:v></x:c></x:row></x:sheetData></x:worksheet>`;
  const file = book(sheet, {
    'xl/sharedStrings.xml': '<sst><si/><si><r><t>Two </t></r><r><t>runs</t></r><rPh><t>no</t></rPh></si></sst>',
    'xl/styles.xml': '<styleSheet><numFmts><numFmt numFmtId="170" formatCode="&quot;days&quot; 0"/></numFmts><cellStyleXfs><xf numFmtId="14"/></cellStyleXfs><cellXfs><xf numFmtId="0"/><xf numFmtId="14"/><xf numFmtId="170"/></cellXfs></styleSheet>',
  });
  const first = await readXlsx(file);
  assert.deepEqual(first.sheetNames, ['Data & more', 'Other']);
  assert.deepEqual(first.rows, [[], [null, 'Two runs', null, 'a&b'], [new Date(2026, 1, 1), 5, false, '#N/A']]);
  assert.deepEqual((await readXlsx(file, {sheet: 'Other'})).rows, [[7, null, 9]]);
  assert.deepEqual((await readXlsx(file.buffer, {sheet: 1})).rows, [[7, null, 9]]);
  await assert.rejects(readXlsx(file, {sheet: 'Nope'}), /no sheet "Nope"/);
});

test('damaged, foreign and oversized files are rejected', async () => {
  await assert.rejects(readXlsx(new Uint8Array(100)), /not an .xlsx/);
  await assert.rejects(readXlsx(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, ...Array(100).fill(0)])), /password-protected/);
  await assert.rejects(readXlsx('text'), /Pass a File/);
  await assert.rejects(readXlsx(makeZip({'a.txt': 'x'})), /not an .xlsx/);
  await assert.rejects(readXlsx(book(`<worksheet>${' '.repeat(5_000_000)}</worksheet>`), {maxBytes: 1_000_000}), /too large/);
  await assert.rejects(readXlsx(book('<worksheet><sheetData><row r="1"><c r="XFD1"><v>1</v></c></row></sheetData></worksheet>'), {maxCells: 100}), /more than 100 cells/);
  await assert.rejects(readXlsx(book('<worksheet><sheetData><row r="9999999"><c r="A9999999"><v>1</v></c></row></sheetData></worksheet>')), /damaged/);
});

test('sheet rows become validated records and problems are reported with Excel row numbers', () => {
  const columns = [{id: 'name', header: 'Full name', field: 'person.name', editor: 'text'}, {id: 'amount', editor: 'number', validate: value => value < 0 ? 'Negative' : null},
    {id: 'state', editor: 'select', editorOptions: [{value: 1, label: 'Open'}]}, {id: 'due', editor: 'date'}, {id: 'paid', editor: 'checkbox'}, {id: 'absent'}];
  const result = rowsFromSheet([[' full NAME ', 'Amount', 'State', 'Due', 'Paid', 'Extra', null],
    [600001, '12.5', 'Open', new Date(2026, 11, 28), true, 'x'], [null, null, null, null, null, 'only extra'],
    ['B', -4, 'Closed', null, 'yes'], ['C', new Date(), 1, null, false]], columns, {createRow: (record, index) => ({...record, id: index + 1})});
  assert.deepEqual(result.rows, [{person: {name: '600001'}, amount: 12.5, state: 1, due: '2026-12-28', paid: true, id: 1}]);
  assert.deepEqual(result.errors.map(error => [error.row, error.columnId]), [[4, 'amount'], [4, 'state'], [4, 'paid'], [5, 'amount']]);
  assert.deepEqual(result.unmatchedHeaders, ['Extra']); assert.deepEqual(result.missingColumns, ['absent']);
  assert.throws(() => {const {errors} = rowsFromSheet([['x'], [1]], [{id: 'x', field: '__proto__.polluted'}]); if (errors.length) throw new Error(errors[0].message);}, /cannot be imported/);
  assert.equal({}.polluted, undefined);
});

test('print output escapes data, uses formats and refuses unbounded or unsafe options', () => {
  const html = toPrintHtml([{a: '<script>x</script>', n: 5}], [{id: 'a', header: 'A&B'}, {id: 'n', format: value => `₹${value}`}], {title: '</title><b>', orientation: 'landscape',
    getCellFormat: ({columnId}) => columnId === 'n' ? {style: {backgroundColor: '"><i>', fontWeight: 600, paddingLeft: 4}} : null});
  assert.ok(!/<script|<b>|<i>/.test(html));
  assert.match(html, /₹5/); assert.match(html, /A4 landscape/); assert.match(html, /font-weight:600;padding-left:4px/);
  assert.match(toPrintHtml([{a: 7}], [{id: 'a', format: () => ({type: 'b', props: {}})}]), />7</);
  assert.throws(() => toPrintHtml([], [], {pageSize: 'A4;}'}), /Page size/);
  assert.throws(() => toPrintHtml([{}, {}], [{id: 'a'}], {maxRows: 1}), /limited to 1/);
});

test('conditional formats support rules, whole rows, scales and overlap', () => {
  const columns = [{id: 'a'}, {id: 'b'}], rows = [{a: 0, b: 'x'}, {a: 10, b: 'y'}];
  const format = createConditionalFormat([
    {when: {type: 'text', columnId: 'b', operator: 'equals', value: 'x'}, style: {color: 'red', fontWeight: 600}, className: 'one'},
    {columnId: ['a'], when: value => value === 0, style: {color: 'blue'}, className: 'two'},
    {type: 'scale', columnId: 'a', colors: ['#000', '#ffffff']},
  ], columns, rows);
  const cell = (row, columnId) => format({row, columnId, value: row[columnId]});
  assert.deepEqual(cell(rows[0], 'b'), {style: {color: 'red', fontWeight: 600}, className: 'one', title: undefined});
  assert.deepEqual(cell(rows[0], 'a').style, {color: '#ffffff', fontWeight: 600, backgroundColor: '#000000'});
  assert.equal(cell(rows[0], 'a').className, 'one two');
  assert.deepEqual(cell(rows[1], 'a').style, {backgroundColor: '#ffffff', color: '#000000'});
  assert.equal(cell(rows[1], 'b'), undefined);
  assert.throws(() => createConditionalFormat([{columnId: 'z', when: () => true}], columns), /Unknown column/);
  assert.throws(() => createConditionalFormat([{type: 'scale', columnId: 'a', colors: ['red', 'blue']}], columns), /hex/);
  assert.equal(combineFormats(null, () => undefined)({}), undefined);
});

test('themes produce scoped CSS and cannot break out of it', () => {
  assert.equal(createThemeCss('brand', {accent: '#123456', borderRadius: 8, colorScheme: 'dark'}),
    '.sg-grid.pg-theme-brand {\n  --pg-accent: #123456;\n  --pg-radius: 8px;\n  color-scheme: dark;\n}\n');
  assert.deepEqual(themeVariables({fontSize: 14, hover: ''}), {'--pg-font-size': '14px'});
  assert.throws(() => themeVariables({accent: 'red;} body{display:none'}), /Invalid value/);
  assert.throws(() => themeVariables({nope: 'red'}), /Unknown/);
  assert.throws(() => createThemeCss('A b', {}), /Theme names/);
});

test('fills continue even steps and repeat everything else', () => {
  assert.deepEqual(fillSeries([5], 3), [5, 5, 5]);
  assert.deepEqual(fillSeries([0.1, 0.2], 3), [0.3, 0.4, 0.5]);
  assert.deepEqual(fillSeries([10, 20], 2, true), [0, -10]);
  assert.deepEqual(fillSeries([1, 2, 4], 4), [1, 2, 4, 1]);
  assert.deepEqual(fillSeries(['a', 'b', 'c'], 4, true), ['c', 'b', 'a', 'c']);
  assert.deepEqual(fillSeries(['2026-12-30', '2026-12-31'], 2), ['2027-01-01', '2027-01-02']);
  assert.deepEqual(fillSeries([1, null], 2), [1, null]);
  const box = {top: 2, bottom: 3, left: 1, right: 1};
  assert.deepEqual(fillArea(box, {row: 6, col: 2}), {top: 4, bottom: 6, left: 1, right: 1, axis: 'row', backwards: false});
  assert.deepEqual(fillArea(box, {row: 2, col: 0}), {top: 2, bottom: 3, left: 0, right: 0, axis: 'col', backwards: true});
  assert.equal(fillArea(box, {row: 3, col: 1}), null);
});

test('rows move before or after a target without changing the input', () => {
  const rows = [1, 2, 3, 4], id = value => value;
  assert.deepEqual(moveRow(rows, id, {id: 1, targetId: 3, position: 'after'}), [2, 3, 1, 4]);
  assert.deepEqual(moveRow(rows, id, {id: 4, targetId: 1, position: 'before'}), [4, 1, 2, 3]);
  assert.equal(moveRow(rows, id, {id: 1, targetId: 2, position: 'before'}), rows);
  assert.deepEqual(rows, [1, 2, 3, 4]);
  assert.throws(() => moveRow(rows, id, {id: 9, targetId: 1, position: 'after'}), /unknown row/);
});
