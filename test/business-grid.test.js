import {test, afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
const dom = new JSDOM('<div id="app"></div>', {url: 'http://localhost'});
globalThis.window = dom.window; globalThis.document = dom.window.document;
globalThis.navigator ??= dom.window.navigator;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Object.defineProperty(window.HTMLElement.prototype, 'clientWidth', {configurable: true, get: () => 1000});
const {default: React, act, useState} = await import('react');
const {createRoot} = await import('react-dom/client');
const {DataGrid, useBatchEditing, useGridHistory, compileFilter} = await import('../src/index.js');
const {FilterBuilder} = await import('../src/filters.js');
const h = React.createElement;
const rows = [1, 2, 3, 4, 5].map(id => ({id, name: `Row ${id}`, amount: id * 10, other: 0}));
const columns = [{id: 'name', header: 'Name', editable: true}, {id: 'amount', header: 'Amount', editable: true, editor: 'number', validate: value => value > 1000 ? 'Too large' : null}, {id: 'other', header: 'Other', editable: true, editor: 'number'}];
const getRowId = row => row.id;
let root;
afterEach(async () => {if (root) await act(async () => root.unmount()); root = null; delete document.elementFromPoint;});
async function render(element) {root = createRoot(document.getElementById('app')); await act(async () => root.render(element));}
const all = selector => [...document.querySelectorAll(selector)];
const cell = (row, label) => {
  const index = all('.sg-header [role=columnheader]').findIndex(element => element.getAttribute('aria-label') === label);
  return document.querySelector(`[data-pg-row="${row}"]`).children[index];
};
const click = async (element, options) => act(async () => element.dispatchEvent(new window.MouseEvent('click', {bubbles: true, ...options})));
const key = async (element, name, options) => act(async () => element.dispatchEvent(new window.KeyboardEvent('keydown', {key: name, bubbles: true, cancelable: true, ...options})));
const pointer = async (target, type, options = {}) => act(async () => {
  const event = new window.MouseEvent(type, {bubbles: true, cancelable: true, button: 0, ...options});
  Object.defineProperty(event, 'pointerId', {value: 1}); target.dispatchEvent(event);
});
const change = async (element, value) => act(async () => {
  Object.getOwnPropertyDescriptor(element.constructor.prototype, 'value').set.call(element, value);
  element.dispatchEvent(new window.Event(element.tagName === 'SELECT' ? 'change' : 'input', {bubbles: true}));
});
let history, batch;
function HistoryGrid(props) {
  history = useGridHistory(rows, {getRowId, columns});
  return h(DataGrid, {rows: history.rows, columns, getRowId, cellSelection: true, onCellEdit: history.onCellEdit, onPasteCells: history.onPasteCells, ...props});
}
const amounts = () => history.rows.map(row => row.amount);

test('the fill handle continues a series, previews it and is one undo step', async () => {
  await render(h(HistoryGrid, {enableFillHandle: true}));
  assert.equal(all('.pg-fill-handle').length, 0);
  await click(cell(0, 'Amount')); await click(cell(1, 'Amount'), {shiftKey: true});
  assert.equal(all('.pg-fill-handle').length, 1);
  assert.ok(cell(1, 'Amount').querySelector('.pg-fill-handle'));
  await act(async () => history.onPasteCells([{id: 2, columnId: 'amount', value: 15}]));
  await click(cell(0, 'Amount')); await click(cell(1, 'Amount'), {shiftKey: true});
  document.elementFromPoint = () => cell(3, 'Amount');
  await pointer(cell(1, 'Amount').querySelector('.pg-fill-handle'), 'pointerdown'); await pointer(window, 'pointermove');
  assert.equal(all('.pg-fill-preview').length, 2);
  await pointer(window, 'pointerup');
  assert.deepEqual(amounts(), [10, 15, 20, 25, 50]);
  assert.equal(all('.pg-fill-preview').length, 0);
  await act(async () => history.undo());
  assert.deepEqual(amounts(), [10, 15, 30, 40, 50]);
});

test('a fill is cancelled by Escape and rejected as a whole when a value is invalid', async () => {
  const errors = [];
  await render(h(HistoryGrid, {enableFillHandle: true, onEditError: error => errors.push(error.message)}));
  await click(cell(0, 'Amount'));
  document.elementFromPoint = () => cell(4, 'Amount');
  await pointer(document.querySelector('.pg-fill-handle'), 'pointerdown'); await pointer(window, 'pointermove');
  await key(window, 'Escape'); await pointer(window, 'pointerup');
  assert.deepEqual(amounts(), [10, 20, 30, 40, 50]);
  await act(async () => history.onPasteCells([{id: 1, columnId: 'amount', value: 100}, {id: 2, columnId: 'amount', value: 600}]));
  await click(cell(0, 'Amount')); await click(cell(1, 'Amount'), {shiftKey: true});
  await pointer(document.querySelector('.pg-fill-handle'), 'pointerdown'); await pointer(window, 'pointermove'); await pointer(window, 'pointerup');
  assert.deepEqual(amounts(), [100, 600, 30, 40, 50]);
  assert.deepEqual(errors, ['Too large']);
});

test('Ctrl+D and Ctrl+R fill from the keyboard, only when filling is enabled', async () => {
  await render(h(HistoryGrid, {enableFillHandle: true}));
  await click(cell(0, 'Amount')); await click(cell(2, 'Amount'), {shiftKey: true});
  await key(cell(2, 'Amount'), 'd', {ctrlKey: true});
  assert.deepEqual(amounts(), [10, 10, 10, 40, 50]);
  await click(cell(3, 'Amount')); await click(cell(3, 'Other'), {shiftKey: true});
  await key(cell(3, 'Other'), 'r', {ctrlKey: true});
  assert.equal(history.rows[3].other, 40);
  await act(async () => root.unmount());
  await render(h(HistoryGrid));
  await click(cell(0, 'Amount')); await click(cell(2, 'Amount'), {shiftKey: true});
  assert.equal(all('.pg-fill-handle').length, 0);
  await key(cell(2, 'Amount'), 'd', {ctrlKey: true});
  assert.deepEqual(amounts(), [10, 20, 30, 40, 50]);
});

function ReorderGrid(props) {return h(HistoryGrid, {onRowReorder: move => history.onRowReorder(move), ...props});}
const ids = () => history.rows.map(row => row.id);
test('rows move by pointer and by keyboard, and the move is announced', async () => {
  await render(h(ReorderGrid));
  assert.equal(all('.sg-header [role=columnheader]')[0].getAttribute('aria-label'), 'Move row');
  const target = cell(3, 'Name');
  target.getBoundingClientRect = () => ({top: 100, height: 40});
  document.elementFromPoint = () => target;
  await pointer(document.querySelector('[aria-label="Move row 1"]'), 'pointerdown'); await pointer(window, 'pointermove', {clientY: 130});
  assert.equal(all('.pg-row-drop-after').length, 1);
  await pointer(window, 'pointerup', {clientY: 130});
  assert.deepEqual(ids(), [2, 3, 4, 1, 5]);
  assert.match(document.querySelector('[aria-live].pg-visually-hidden').textContent, /position 4$/);
  await key(cell(3, 'Name'), 'ArrowUp', {altKey: true});
  assert.deepEqual(ids(), [2, 3, 1, 4, 5]);
  assert.equal(document.activeElement, cell(2, 'Name'));
  assert.match(document.querySelector('[aria-live].pg-visually-hidden').textContent, /position 3$/);
  await key(cell(0, 'Name'), 'ArrowUp', {altKey: true});
  assert.deepEqual(ids(), [2, 3, 1, 4, 5]);
});

test('sorted and hierarchical grids do not move rows', async () => {
  const moves = [];
  await render(h(HistoryGrid, {onRowReorder: move => moves.push(move), sort: [{id: 'name', direction: 'desc'}]}));
  assert.equal(document.querySelector('.pg-drag-handle').getAttribute('aria-disabled'), 'true');
  await key(cell(1, 'Name'), 'ArrowDown', {altKey: true});
  assert.deepEqual(moves, []);
});

test('cell formats style cells without changing geometry', async () => {
  await render(h(HistoryGrid, {fillWidth: false, columnState: [{id: 'amount', pinned: 'left'}], getCellFormat: ({columnId, value}) => columnId === 'amount' && value > 20
    ? {style: {backgroundColor: 'rgb(1, 2, 3)', width: 1}, className: 'hot', title: 'High'} : undefined}));
  const hot = cell(2, 'Amount');
  assert.equal(hot.style.backgroundColor, 'rgb(1, 2, 3)'); assert.equal(hot.style.width, '160px');
  assert.ok(hot.classList.contains('hot')); assert.equal(hot.title, 'High');
  assert.ok(!cell(0, 'Amount').classList.contains('hot'));
});

let settle, sent, setSource;
function BatchGrid() {
  const [source, setRows] = useState(rows); setSource = setRows;
  batch = useBatchEditing(source, {getRowId, columns, onSave: changes => new Promise((resolve, reject) => {
    sent = changes;
    settle = error => {if (error) {reject(error); return;} setRows(previous => previous.map(row => changes.filter(item => item.id === row.id).reduce((next, item) => ({...next, [item.columnId]: item.value}), row))); resolve();};
  })});
  return h(DataGrid, {rows: batch.rows, columns, getRowId, onCellEdit: batch.onCellEdit, getCellFormat: batch.getCellFormat});
}
const edit = (id, value, columnId = 'amount') => act(async () => batch.onCellEdit({id, columnId, value}));
test('batch edits are drafts until saved, and typing the old value back removes one', async () => {
  await render(h(BatchGrid));
  await edit(1, 11); await edit(2, 22); await edit(2, 20);
  assert.deepEqual(batch.changes.map(({id, value, previousValue}) => [id, value, previousValue]), [[1, 11, 10]]);
  assert.equal(all('.pg-cell-changed').length, 1); assert.match(cell(0, 'Amount').title, /Was: 10/);
  await assert.rejects(async () => batch.onCellEdit({id: 3, columnId: 'amount', value: 5000}), /Too large/);
  assert.equal(batch.changes.length, 1);
  // A refresh keeps the draft on top of the new data.
  await act(async () => setSource(previous => previous.map(row => ({...row, other: 7}))));
  assert.deepEqual([batch.rows[0].amount, batch.rows[0].other], [11, 7]);
  await act(async () => batch.revertCell(1, 'amount'));
  assert.equal(batch.hasChanges, false);
});
test('a failed save keeps drafts, and edits made while saving survive a success', async () => {
  await render(h(BatchGrid));
  await edit(1, 11);
  let result;
  await act(async () => {result = batch.save();});
  assert.equal(batch.saving, true);
  await act(async () => {settle(new Error('Offline')); assert.equal(await result, false);});
  assert.equal(batch.error.message, 'Offline'); assert.equal(batch.changes.length, 1); assert.equal(batch.saving, false);
  await act(async () => {result = batch.save(); assert.equal(batch.save(), result);});
  await edit(3, 33);
  await act(async () => {settle(); assert.equal(await result, true);});
  assert.equal(sent.length, 1); assert.equal(batch.error, null);
  assert.deepEqual(batch.changes.map(item => item.id), [3]); assert.equal(batch.rows[0].amount, 11);
  await act(async () => batch.discard());
  assert.equal(batch.rows[2].amount, 30);
});

const filterColumns = [{id: 'name', header: 'Name'}, {id: 'amount', header: 'Amount', filterType: 'number'}, {id: 'due', header: 'Due', filterType: 'date'}, {id: 'state', header: 'State', filterType: 'select', filterOptions: [{value: 1, label: 'Open'}, {value: 2, label: 'Paid'}]}];
const button = text => all('button').find(element => element.textContent === text);
const labelled = text => all('[aria-label]').find(element => element.getAttribute('aria-label') === text);
test('the filter builder only emits complete, valid expressions', async () => {
  const emitted = [];
  await render(h(FilterBuilder, {columns: filterColumns, onChange: value => {compileFilter(value, filterColumns); emitted.push(value);}}));
  await click(button('Add condition'));
  assert.equal(document.activeElement, labelled('Column'));
  assert.deepEqual(emitted, []);
  await change(labelled('Value: Name'), 'ada');
  assert.deepEqual(emitted.at(-1), {type: 'and', conditions: [{type: 'text', columnId: 'name', operator: 'contains', value: 'ada'}]});
  await change(labelled('Column'), 'amount');
  assert.equal(emitted.at(-1), null);
  await change(labelled('Operator: Amount'), 'between');
  await change(labelled('From: Amount'), '10'); await change(labelled('To: Amount'), '5');
  assert.equal(emitted.at(-1), null); assert.match(document.body.textContent, /must not be before/);
  await change(labelled('To: Amount'), '50');
  assert.deepEqual(emitted.at(-1).conditions[0], {type: 'number', columnId: 'amount', operator: 'between', value: 10, valueTo: 50});
  await change(labelled('Column'), 'state');
  await act(async () => all('input[type=checkbox]')[1].click());
  assert.deepEqual(emitted.at(-1).conditions[0], {type: 'set', columnId: 'state', operator: 'in', values: [2]});
  await change(document.querySelector('.pg-filter-actions select'), 'none');
  assert.equal(emitted.at(-1).type, 'not'); assert.equal(emitted.at(-1).condition.type, 'or');
  await click(button('Add group'));
  assert.equal(all('.pg-filter-group').length, 2);
  await click(labelled('Remove condition: State'));
  assert.equal(document.activeElement, button('Add condition')); assert.equal(emitted.at(-1), null);
  await click(button('Clear all'));
  assert.equal(all('.pg-filter-rule').length, 0);
});
test('the filter builder loads saved expressions unchanged and follows outside changes', async () => {
  const value = {type: 'or', conditions: [{type: 'text', columnId: 'name', operator: 'equals', value: 'Ada', caseSensitive: true},
    {type: 'not', condition: {type: 'and', conditions: [{type: 'date', columnId: 'due', operator: 'lessThan', value: '2026-12-28'}, {type: 'number', columnId: 'amount', operator: 'blank'}]}}]};
  const emitted = [], show = next => act(async () => root.render(h(FilterBuilder, {columns: filterColumns, value: next, onChange: item => emitted.push(item)})));
  await render(h(FilterBuilder, {columns: filterColumns, value, onChange: item => emitted.push(item)}));
  assert.equal(labelled('Value: Due').value, '2026-12-28');
  await change(labelled('Value: Name'), 'Ben');
  assert.deepEqual(emitted.at(-1), {...value, conditions: [{...value.conditions[0], value: 'Ben'}, value.conditions[1]]});
  await show(null);
  assert.equal(all('.pg-filter-rule').length, 0);
});
