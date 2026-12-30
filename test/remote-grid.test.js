import {test} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
const dom = new JSDOM('<div id="app"></div>', {url: 'http://localhost'});
globalThis.window = dom.window; globalThis.document = dom.window.document;
globalThis.navigator ??= dom.window.navigator;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const {default: React, act, useState} = await import('react');
const {createRoot} = await import('react-dom/client');
const {DataGrid, RemoteDataGrid, RemoteDetail, RemotePivotGrid, useOptimisticEditing, useRemoteEditing} = await import('../src/index.js');
const {createBlockDatasource, createDetailLoader, createPivotDatasource, createTreeDatasource} = await import('../src/datasource.js');
const h = React.createElement, getRowId = row => row.id;
const columns = [{id: 'id', header: 'ID'}, {id: 'value', header: 'Value', editable: true, validate: value => value === 'never' ? 'Not allowed' : null}];
const settle = () => act(async () => {await new Promise(resolve => setTimeout(resolve, 5));});
async function mount(element) {
  const root = createRoot(document.getElementById('app'));
  await act(async () => root.render(element)); await settle();
  return () => act(async () => root.unmount());
}
const rows = () => [...document.querySelectorAll('.sg-viewport [role=row]')];
const texts = () => rows().map(row => row.textContent);
const cell = (row, col) => rows()[row].querySelectorAll('[role=gridcell]')[col];
const click = element => act(async () => element.click());
const source = (count = 40, extra = {}) => createBlockDatasource({getRowId, blockSize: 20, load: async ({startRow, endRow}) =>
  ({rows: Array.from({length: Math.min(count, endRow) - startRow}, (_, index) => ({id: startRow + index, value: `v${startRow + index}`})), rowCount: count}), ...extra});

test('a remote tree opens by click and keyboard, and reports its hierarchy', async () => {
  const datasource = createTreeDatasource({getRowId, hasChildren: row => row.id < 3, load: async ({parentId}) =>
    parentId === null ? {rows: [{id: 1, value: 'one'}, {id: 2, value: 'two'}], rowCount: 2} : {rows: [{id: parentId * 10, value: 'child'}], rowCount: 1}});
  const unmount = await mount(h(RemoteDataGrid, {datasource, columns, getRowId}));
  assert.ok(document.querySelector('[role=treegrid]'));
  assert.equal(rows()[0].getAttribute('aria-expanded'), 'false');
  await click(rows()[0].querySelector('.pg-tree-toggle')); await settle();
  assert.deepEqual(rows().map(row => [row.getAttribute('aria-level'), row.getAttribute('aria-expanded')]), [['1', 'true'], ['2', null], ['1', 'false']]);
  assert.ok(texts()[1].includes('10'));
  await act(async () => cell(0, 0).dispatchEvent(new window.KeyboardEvent('keydown', {key: 'ArrowLeft', bubbles: true}))); await settle();
  assert.equal(rows().length, 2);
  await unmount(); datasource.dispose();
});

test('live updates and refresh show at once, also when the grid was empty', async () => {
  let data = [{id: 1, value: 'a'}];
  const datasource = createBlockDatasource({getRowId, load: async () => ({rows: data, rowCount: data.length})});
  const unmount = await mount(h(RemoteDataGrid, {datasource, columns, getRowId}));
  await act(async () => datasource.applyTransaction({patch: [{id: 1, changes: {value: 'live'}}]}));
  assert.equal(cell(0, 1).textContent, 'live');
  data = []; await act(async () => datasource.applyTransaction({remove: [1]})); await settle();
  assert.equal(rows().length, 0);
  data = [{id: 2, value: 'back'}]; await act(async () => datasource.applyTransaction({add: data})); await settle();
  assert.equal(cell(0, 1).textContent, 'back');
  await unmount(); datasource.dispose();
});

test('remote details load once, survive closing, and offer a retry', async () => {
  let fail = true; const calls = [], datasource = source(100000);
  const loader = createDetailLoader({load: async ({id, row}) => {calls.push(id); if (id === 1 && fail) throw new Error('offline'); return `lines of ${row.value}`;}});
  const unmount = await mount(h(RemoteDataGrid, {datasource, columns, getRowId, showRowNumbers: true, renderDetailPanel: ({row, rowId}) => h(RemoteDetail, {loader, id: rowId, row}, ({data}) => data)}));
  const total = Number(document.querySelector('[role=grid]').getAttribute('aria-rowcount'));
  await click(document.querySelector('[aria-label="Expand details 0"]')); await settle();
  assert.equal(rows()[1].className, 'pg-detail-row'); assert.equal(rows()[1].textContent, 'lines of v0');
  assert.equal(rows()[1].style.top, '36px'); assert.equal(rows()[2].style.top, '216px');
  assert.ok(rows()[2].textContent.startsWith('+2'), rows()[2].textContent);
  assert.equal(Number(document.querySelector('[role=grid]').getAttribute('aria-rowcount')), total + 1);
  await click(document.querySelector('[aria-label="Expand details 1"]')); await settle();
  assert.match(rows()[3].textContent, /offline/);
  fail = false; await click(rows()[3].querySelector('button')); await settle(); assert.equal(rows()[3].textContent, 'lines of v1');
  await click(document.querySelector('[aria-label="Collapse details 0"]')); await click(document.querySelector('[aria-label="Expand details 0"]')); await settle();
  assert.equal(rows()[1].textContent, 'lines of v0'); assert.deepEqual(calls, [0, 1, 1]);
  await unmount(); datasource.dispose(); loader.dispose();
});

test('an open detail follows its row when the server changes the order', async () => {
  let order = [1, 2, 3];
  const datasource = createBlockDatasource({getRowId, load: async () => ({rows: order.map(id => ({id, value: `v${id}`})), rowCount: 3})});
  const unmount = await mount(h(RemoteDataGrid, {datasource, columns, getRowId, renderDetailPanel: ({rowId}) => `detail ${rowId}`}));
  await click(document.querySelector('[aria-label="Expand details 1"]')); assert.equal(texts()[1], 'detail 1');
  order = [3, 2, 1]; await act(async () => datasource.refresh()); await settle();
  assert.deepEqual(texts().map(text => text.replace('+', '').replace('−', '')), ['3v3', '2v2', '1v1', 'detail 1']);
  await unmount(); datasource.dispose();
});

test('a server pivot gets its columns from the result', async () => {
  const datasource = createPivotDatasource({rowGroupBy: ['team'], pivotBy: ['year'], values: [{columnId: 'n'}], load: async () => ({rowCount: 1,
    rows: [{id: 'x', groupValues: {team: 'Red'}, values: {a: 5}}], columns: [{id: 'a', pivotValues: [2026], valueColumnId: 'n', aggregation: 'sum'}]})});
  const unmount = await mount(h(RemotePivotGrid, {datasource, columns: [{id: 'team', header: 'Team'}], getColumn: column => ({format: value => `${value} in ${column.pivotValues[0]}`})}));
  const headers = [...document.querySelectorAll('[role=columnheader]')].map(item => item.textContent);
  assert.ok(headers[0].includes('Team')); assert.ok(headers[1].includes('2026 / n / sum'));
  assert.equal(cell(0, 1).textContent, '5 in 2026');
  await unmount(); datasource.dispose();
});

test('remote edits show at once, roll back on failure, and can be tried again', async () => {
  const datasource = source(3), errors = []; let editing, answer = Promise.reject(new Error('refused')); answer.catch(() => {});
  const Remote = () => {editing = useRemoteEditing(datasource, {columns, save: () => answer, onError: error => errors.push(error.message)});
    return h(RemoteDataGrid, {datasource, columns, getRowId, ...editing});};
  const unmount = await mount(h(Remote)), row = datasource.peekRow(1);
  let result; await act(async () => {result = editing.send([{id: 1, row, columnId: 'value', value: 'mine'}]);
    assert.equal(datasource.peekRow(1).value, 'mine');});
  assert.equal(await result, false); await settle();
  assert.equal(cell(1, 1).textContent, 'v1'); assert.ok(cell(1, 1).className.includes('pg-cell-failed')); assert.equal(cell(1, 1).title, 'Not saved: refused');
  assert.deepEqual(errors, ['refused']); assert.equal(editing.failures.length, 1);
  answer = Promise.resolve([{id: 1, value: 'from server'}]);
  await act(async () => assert.equal(await editing.retry(), true)); await settle();
  assert.equal(cell(1, 1).textContent, 'from server'); assert.equal(cell(1, 1).className, 'sg-cell'); assert.equal(editing.failures.length, 0); assert.equal(editing.saving, false);
  assert.throws(() => editing.send([{id: 1, row, columnId: 'value', value: 'never'}]), /Not allowed/);
  await unmount(); datasource.dispose();
});

test('saves of one row are sent in order, and only the failed one is taken back', async () => {
  const jobs = []; let editing;
  const Client = () => {const [data, setData] = useState([{id: 1, value: 'a', note: ''}]);
    const all = [...columns, {id: 'note', editable: true}];
    editing = useOptimisticEditing(data, {getRowId, columns: all, save: changes => new Promise((resolve, reject) => jobs.push({changes, reject, resolve: () => {
      setData(list => list.map(row => ({...row, [changes[0].columnId]: changes[0].value}))); resolve();}}))});
    return h(DataGrid, {rows: editing.rows, columns: all, getRowId, onCellEdit: editing.onCellEdit, getCellFormat: editing.getCellFormat});};
  const unmount = await mount(h(Client)), edit = (columnId, value) => act(async () => editing.onCellEdit({id: 1, row: editing.rows[0], columnId, value}));
  await edit('value', 'b'); await edit('note', 'n');
  assert.equal(jobs.length, 1, 'the second save waits'); assert.deepEqual(editing.rows[0], {id: 1, value: 'b', note: 'n'}); assert.ok(cell(0, 1).className.includes('pg-cell-saving'));
  await act(async () => jobs[0].reject(new Error('no'))); await settle();
  assert.equal(jobs.length, 2); assert.deepEqual(editing.rows[0], {id: 1, value: 'a', note: 'n'});
  await act(async () => jobs[1].resolve()); await settle();
  assert.deepEqual(editing.rows[0], {id: 1, value: 'a', note: 'n'}); assert.equal(editing.saving, false);
  await act(async () => editing.dismiss()); assert.equal(cell(0, 1).className, 'sg-cell');
  await unmount();
});

test('live updates of client rows keep an open editor and the cell selection', async () => {
  let setRows; const ranges = [];
  const Live = () => {const [data, set] = useState([{id: 1, value: 'a'}, {id: 2, value: 'b'}]); setRows = set;
    return h(DataGrid, {rows: data, columns, getRowId, cellSelection: true, onCellRangeChange: range => ranges.push(range), onCellEdit() {}});};
  const unmount = await mount(h(Live));
  await click(cell(1, 1)); await act(async () => cell(1, 1).dispatchEvent(new window.MouseEvent('dblclick', {bubbles: true})));
  await act(async () => setRows(list => list.map(row => ({...row, tick: 1}))));
  assert.ok(document.querySelector('.pg-editor input')); assert.ok(cell(1, 1).className.includes('pg-cell-selected'));
  await act(async () => setRows(list => list.slice(0, 1)));
  assert.equal(document.querySelector('.pg-editor'), null); assert.equal(document.querySelector('.pg-cell-selected'), null);
  await unmount();
});
