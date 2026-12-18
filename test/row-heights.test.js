import {test, afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
const dom = new JSDOM('<div id="app"></div>', {url: 'http://localhost'});
globalThis.window = dom.window; globalThis.document = dom.window.document;
globalThis.navigator ??= dom.window.navigator;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Object.defineProperty(window.HTMLElement.prototype, 'clientWidth', {configurable: true, get: () => 1000});
const {default: React, act} = await import('react');
const {createRoot} = await import('react-dom/client');
const {DataGrid} = await import('../src/index.js');
const {createSizedLayout, createRowLayout} = await import('../src/row-layout.js');
const h = React.createElement;
const getRowId = row => row.id;
const rows = Array.from({length: 50}, (_, index) => ({id: index + 1, name: `Row ${index + 1}`, tall: index % 3 === 0}));
const columns = [{id: 'name', header: 'Name'}];
let root;
afterEach(async () => {if (root) await act(async () => root.unmount()); root = null;});
const mount = props => {
  root ??= createRoot(document.getElementById('app'));
  return act(async () => root.render(h(DataGrid, {rows, columns, getRowId, height: 400, ...props})));
};
const bodyRows = () => [...document.querySelectorAll('[role=rowgroup] .sg-row')];

test('sized layout: exact prefix offsets, heights and binary-search boundaries', () => {
  const layout = createSizedLayout(4, index => [30, 60, 20, 40][index]);
  assert.equal(layout.total, 150);
  assert.deepEqual([0, 1, 2, 3, 4].map(layout.offset), [0, 30, 90, 110, 150]);
  assert.deepEqual([0, 1, 2, 3].map(layout.height), [30, 60, 20, 40]);
  assert.equal(layout.indexAt(0), 0); assert.equal(layout.indexAt(29.9), 0); assert.equal(layout.indexAt(30), 1);
  assert.equal(layout.indexAt(109), 2); assert.equal(layout.indexAt(110), 3); assert.equal(layout.indexAt(10_000), 4);
  assert.equal(createSizedLayout(0, () => 1).total, 0);
  // The old entry-based signature is unchanged.
  assert.equal(createRowLayout([{type: 'row'}, {type: 'detail'}], 36, 100).total, 136);
});

test('sized layout handles a million rows quickly', () => {
  const start = performance.now();
  const layout = createSizedLayout(1_000_000, index => index % 2 ? 48 : 32);
  assert.equal(layout.total, 40_000_000);
  assert.equal(layout.indexAt(40 * 500_000), 500_000);
  assert.ok(performance.now() - start < 1000);
});

test('getRowHeight positions and sizes rows; invalid answers fall back to rowHeight', async () => {
  const getRowHeight = ({row}) => row.tall ? 72 : row.id === 2 ? 5 : undefined;
  await mount({getRowHeight, rowHeight: 36});
  const rendered = bodyRows();
  assert.equal(rendered[0].style.height, '72px');
  assert.equal(rendered[1].style.height, '36px'); // 5 is below the 20px minimum
  assert.equal(rendered[1].style.top, '72px');
  assert.equal(rendered[2].style.top, '108px');
  assert.equal(rendered[3].style.top, '144px');
  assert.equal(rendered[3].querySelector('.sg-cell').style.height, '72px');
  const total = 17 * 72 + 33 * 36;
  assert.equal(document.querySelector('[role=rowgroup]').style.height, `${total}px`);
});

test('getRowHeight receives source indices across pages and combines with detail panels', async () => {
  const seen = [];
  await mount({pagination: true, pageSize: 10, initialState: {page: 1, pageSize: 10}, getRowHeight: ({index}) => {seen.push(index); return 40;}});
  assert.equal(Math.min(...seen), 10); assert.equal(Math.max(...seen), 19);
  await act(async () => root.unmount()); root = null;
  await mount({getRowHeight: () => 50, renderDetailPanel: ({row}) => h('p', null, row.name), detailRowHeight: 100,
    initialState: {expandedDetailIds: [1]}});
  const rendered = [...document.querySelectorAll('[role=rowgroup] [role=row]')];
  assert.equal(rendered[1].className, 'pg-detail-row');
  assert.equal(rendered[2].style.top, '150px');
});

test('theme accepts auto and renders a theme class', async () => {
  await mount({theme: 'auto'});
  assert.ok(document.querySelector('.sg-grid').classList.contains('pg-theme-auto'));
});
