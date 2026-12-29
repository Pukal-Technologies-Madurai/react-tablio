import {test, afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
const dom = new JSDOM('<div id="app"></div>', {url: 'http://localhost', pretendToBeVisual: true});
globalThis.window = dom.window; globalThis.document = dom.window.document;
globalThis.navigator ??= dom.window.navigator;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Object.defineProperty(window.HTMLElement.prototype, 'clientWidth', {configurable: true, get: () => 1000});
const {default: React, act, StrictMode} = await import('react');
const {createRoot} = await import('react-dom/client');
const {DataGrid} = await import('../src/index.js');
const {definePlugin, persistState, statusBar} = await import('../src/plugins.js');
const h = React.createElement;
const rows = [{id: 1, name: 'Mina', pay: 30}, {id: 2, name: 'Arun', pay: 10}, {id: 3, name: 'Zoe', pay: 20}];
const columns = [{id: 'name', header: 'Name', editable: true}, {id: 'pay', header: 'Pay'}];
const getRowId = row => row.id;
let root;
afterEach(async () => {if (root) await act(async () => root.unmount()); root = null;});
const mount = async (props, wrap = element => element) => {
  root ??= createRoot(document.getElementById('app'));
  await act(async () => root.render(wrap(h(DataGrid, {rows, columns, getRowId, ...props}))));
};
const all = selector => [...document.querySelectorAll(selector)];
const cell = (row, col) => all('.sg-viewport .sg-row')[row].querySelectorAll('.sg-cell')[col];
const fire = (element, event) => act(async () => {element.dispatchEvent(event);});
const click = (element, init) => fire(element, new window.MouseEvent('click', {bubbles: true, ...init}));
const press = (element, key) => fire(element, new window.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}));
const memory = (initial = {}) => {const data = {...initial}; return {data, getItem: key => data[key] ?? null, setItem: (key, value) => {data[key] = value;}};};

test('no component receives the grid or its rows as a prop', async () => {
  // React's development build compares the props of every component, which froze large grids for seconds.
  await mount({enableGrouping: true, showToolbar: true, pagination: true, showColumnFilters: true, selectionMode: 'multiple', plugins: [statusBar()], pinnedTopRows: [{id: 9, name: 'Top', pay: 1}]});
  const element = document.querySelector('.sg-grid'), fiberKey = Object.keys(element).find(key => key.startsWith('__reactFiber$'));
  const found = [];
  const visit = fiber => {
    for (let next = fiber; next; next = next.sibling) {
      if (typeof next.type === 'function') {
        const values = Object.values(next.memoizedProps);
        if (values.some(value => value === rows || value?.gridRef || Array.isArray(value?.rows))) found.push(next.type.name);
      }
      visit(next.child);
    }
  };
  visit(element[fiberKey].child);
  assert.deepEqual(found, []);
});

test('plugins change columns, add formatting, toolbar and menu entries', async () => {
  const chosen = [];
  const plugins = [definePlugin({name: 'extra', transformColumns: list => [...list, {id: 'double', header: 'Double', valueGetter: row => row.pay * 2}],
    getCellFormat: ({value}) => value > 25 ? {className: 'high', style: {color: 'red'}} : undefined,
    getMenuItems: ({columnId, api}) => columnId === 'pay' ? [{key: 'count', label: 'Count rows', onSelect: () => chosen.push(api.getDisplayedRowCount())}] : undefined,
    renderToolbar: ({rowCount}) => h('button', {id: 'tool'}, `Tool ${rowCount}`)})];
  await mount({plugins, getCellFormat: ({columnId}) => columnId === 'pay' ? {className: 'app', style: {color: 'blue'}} : undefined});
  assert.equal(cell(0, 2).textContent, '60');
  assert.equal(document.getElementById('tool').textContent, 'Tool 3');
  assert.match(cell(0, 1).className, /high app/); assert.equal(cell(0, 1).style.color, 'blue', 'the application has the last word');
  await click(all('[data-pg-column=pay] .pg-menu-button')[0]);
  await click(all('[role=menuitem]').find(item => item.textContent === 'Count rows'));
  assert.deepEqual(chosen, [3]);
  await click(all('[data-pg-column=name] .pg-menu-button')[0]);
  assert.ok(!all('[role=menuitem]').some(item => item.textContent === 'Count rows'));
});

test('a plugin can replace a key and leaves the others to the grid', async () => {
  const seen = [];
  await mount({plugins: [{name: 'keys', onCellKeyDown: (event, {rowId, columnId, value}) => {seen.push(event.key); if (event.key === 'Delete' || event.key === 'ArrowRight') {event.preventDefault(); seen.push([rowId, columnId, value]);}}}]});
  await act(async () => cell(1, 1).focus());
  await press(cell(1, 1), 'Delete');
  assert.deepEqual(seen, ['Delete', [2, 'pay', 10]]);
  await press(cell(1, 1), 'ArrowUp');
  assert.equal(document.activeElement, cell(0, 1));
});

test('setup runs once per name, cleans up, and state changes are reported after mounting', async () => {
  const log = [];
  const plugin = () => ({name: 'log', setup: api => {log.push(`setup ${api.getDisplayedRowCount()}`); return () => log.push('cleanup');}, onStateChange: state => log.push(state.sort.map(rule => rule.direction).join())});
  await mount({plugins: [plugin()]});
  await mount({plugins: [plugin()]});
  assert.deepEqual(log, ['setup 3']);
  await click(all('[data-pg-column=name] button')[0]);
  assert.deepEqual(log, ['setup 3', 'asc']);
  await mount({plugins: []});
  assert.deepEqual(log, ['setup 3', 'asc', 'cleanup']);
});

test('plugin names are required and unique', async () => {
  const quiet = console.error; console.error = () => {};
  try {
    await assert.rejects(mount({plugins: [{name: 'a'}, {name: 'a'}]}), /Duplicate plugin: a/); root = null;
    await assert.rejects(mount({plugins: [{}]}), /need a name/); root = null;
  } finally {console.error = quiet;}
});

test('persistState restores the view, also in Strict Mode, without storing the selection', async () => {
  const storage = memory();
  const make = () => [persistState({key: 'view', storage})];
  await mount({plugins: make(), enableRowSelection: true});
  assert.equal(storage.data.view, undefined, 'nothing is written before the user changes something');
  await click(all('[data-pg-column=name] button')[0]);
  await click(all('.pg-select')[0]);
  const saved = JSON.parse(storage.data.view);
  assert.deepEqual(saved.sort, [{id: 'name', direction: 'asc'}]); assert.equal('selectedIds' in saved, false);
  await act(async () => root.unmount()); root = null;
  await mount({plugins: make()}, element => h(StrictMode, null, element));
  assert.deepEqual(all('.sg-viewport .sg-row').map(row => row.textContent), ['Arun10', 'Mina30', 'Zoe20']);
});

test('persistState ignores broken, outdated and blocked storage', async () => {
  for (const value of ['{', '7', JSON.stringify({sort: [{id: 'gone', direction: 'asc'}]})]) {
    await mount({plugins: [persistState({key: 'view', storage: memory({view: value})})]});
    assert.equal(cell(0, 0).textContent, 'Mina');
    await act(async () => root.unmount()); root = null;
  }
  const blocked = {getItem() {throw new Error('blocked');}, setItem() {throw new Error('blocked');}};
  await mount({plugins: [persistState({key: 'view', storage: blocked})]});
  await click(all('[data-pg-column=name] button')[0]);
  assert.equal(cell(0, 0).textContent, 'Arun');
  assert.throws(() => persistState({}), /requires a key/);
});

test('persistState can keep only some parts', async () => {
  const storage = memory();
  await mount({plugins: [persistState({key: 'view', storage, include: ['sort']})]});
  await click(all('[data-pg-column=pay] button')[0]);
  assert.deepEqual(Object.keys(JSON.parse(storage.data.view)), ['sort']);
});

test('statusBar summarizes the selected range and reserves its height', async () => {
  await mount({plugins: [statusBar({format: String})], cellSelection: true, height: 400});
  const footer = () => all('.pg-plugin-footer')[0].textContent;
  const withFooter = parseInt(all('.sg-viewport')[0].style.height, 10);
  assert.equal(footer(), 'Rows: 3');
  await click(cell(0, 0)); await click(cell(2, 1), {shiftKey: true});
  assert.equal(footer(), 'Rows: 3Count: 6Sum: 60Average: 20');
  await mount({plugins: [], cellSelection: true, height: 400});
  assert.equal(parseInt(all('.sg-viewport')[0].style.height, 10) - withFooter, 36);
});

test('registered editors receive and save raw values', async () => {
  const edits = [], seen = [];
  const Stars = ({value, onChange, onCommit, label, rowId}) => {seen.push([value, label, rowId]); return h('button', {id: 'stars', 'aria-label': label, onClick: () => {onChange({stars: 5}); onCommit();}});};
  await mount({columns: [{id: 'name', header: 'Name', editable: true, editor: 'stars'}, columns[1]], onCellEdit: change => edits.push(change.value),
    plugins: [{name: 'stars', editors: {stars: () => null}}], editors: {stars: Stars}});
  await fire(cell(1, 0), new window.MouseEvent('dblclick', {bubbles: true}));
  assert.deepEqual(seen[0], ['Arun', 'Edit Name', 2]);
  await click(document.getElementById('stars'));
  assert.deepEqual(edits, [{stars: 5}]);
  assert.equal(document.getElementById('stars'), null);
});

test('custom header, paging, empty, loading and error content', async () => {
  let paging;
  const slots = {renderPagination: params => {paging = params; return h('b', null, `p${params.page}`);}, renderNoRows: () => h('i', null, 'Nothing here'), renderLoading: () => 'Hold on',
    renderError: ({error, retry}) => h('button', {id: 'again', onClick: retry}, error.message)};
  await mount({...slots, pagination: true, pageSize: 2, columns: [{...columns[0], renderHeader: ({label, direction}) => `${label}:${direction}`}, columns[1]]});
  assert.equal(all('.pg-header-label')[0].textContent, 'Name:null');
  await act(async () => paging.setPage(1));
  assert.equal(all('.pg-pagination')[0].textContent, 'p1'); assert.equal(cell(0, 0).textContent, 'Zoe');
  await mount({...slots, rows: []}); assert.equal(all('.pg-overlay')[0].textContent, 'Nothing here');
  await mount({...slots, rows: [], loading: true}); assert.equal(all('.pg-overlay')[0].textContent, 'Hold on');
  let retried = 0;
  await mount({...slots, rows: [], error: new Error('Offline'), onRetry: () => {retried++;}});
  await click(document.getElementById('again')); assert.equal(retried, 1);
});
