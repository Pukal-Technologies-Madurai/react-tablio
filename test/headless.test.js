import {test, afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
const dom = new JSDOM('<div id="app"></div>', {url: 'http://localhost', pretendToBeVisual: true});
globalThis.window = dom.window; globalThis.document = dom.window.document;
globalThis.navigator ??= dom.window.navigator;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const {default: React, act, StrictMode} = await import('react');
const {createRoot} = await import('react-dom/client');
const {renderToString} = await import('react-dom/server');
const {columnHelper, useEditing, usePagination, useSelection, useSorting, useTablio, useVirtualization} = await import('../src/headless.js');
const h = React.createElement;

let root;
afterEach(async () => {if (root) await act(async () => root.unmount()); root = null;});
/** Renders a hook and returns a getter for its latest result. */
async function hook(use, initial = {}) {
  let result, props = initial;
  const Probe = () => {result = use(props); return null;};
  root = createRoot(document.getElementById('app'));
  const draw = () => act(async () => root.render(h(StrictMode, null, h(Probe))));
  await draw();
  return {get now() {return result;}, run: change => act(async () => {change(result);}), update: async next => {props = {...props, ...next}; await draw();}};
}
const rows = Object.freeze([
  {id: 1, name: 'Mina', team: 'Red', pay: 30}, {id: 2, name: 'Arun', team: 'Blue', pay: 10},
  {id: 3, name: 'Zoe', team: 'Red', pay: 20}, {id: 4, name: 'Kumar', team: 'Blue', pay: 40}, {id: 5, name: 'Bea', team: 'Red', pay: 50},
]);
const columns = [{id: 'name', header: 'Name', editable: true, validate: value => value ? null : 'Required'}, {id: 'team', header: 'Team'}, {id: 'pay', header: 'Pay', editable: true, editor: 'number', format: value => `$${value}`}];
const names = table => table.rows.map(row => row.row?.name ?? row.key);

test('without features, useTablio shows every row in its original order', async () => {
  const table = await hook(() => useTablio({rows, columns}));
  assert.deepEqual(names(table.now), ['Mina', 'Arun', 'Zoe', 'Kumar', 'Bea']);
  assert.equal(table.now.headers[0].canSort, false);
  assert.equal(table.now.headers[0].getHeaderProps()['aria-sort'], undefined);
  await table.run(now => now.headers[0].toggleSort());
  assert.deepEqual(names(table.now), ['Mina', 'Arun', 'Zoe', 'Kumar', 'Bea']);
});

test('sorting, search and paging work together, and a new search returns to the first page', async () => {
  const table = await hook(() => useTablio({rows, columns, sorting: true, filtering: true, pagination: {initialPageSize: 2}}));
  await table.run(now => now.headers[2].toggleSort());
  assert.deepEqual(names(table.now), ['Arun', 'Zoe']);
  assert.equal(table.now.headers[2].getHeaderProps()['aria-sort'], 'ascending');
  await table.run(now => now.pagination.setPage(99));
  assert.equal(table.now.pagination.page, 2);
  assert.deepEqual(names(table.now), ['Bea']);
  assert.equal(table.now.rows[0].index, 4);
  await table.run(now => now.filtering.setQuery('red'));
  assert.equal(table.now.pagination.page, 0);
  assert.deepEqual(names(table.now), ['Zoe', 'Mina']);
  await table.run(now => now.filtering.setColumnFilter('name', 'be'));
  assert.deepEqual(names(table.now), ['Bea']);
  await table.run(now => now.filtering.clearFilters());
  assert.equal(table.now.rowCount, 5);
});

test('cells carry formatted content, and columns can be hidden and moved', async () => {
  const table = await hook(() => useTablio({rows, columns}));
  assert.deepEqual(table.now.rows[0].getCells().map(cell => cell.content), ['Mina', 'Red', '$30']);
  await table.run(now => now.columnState.changeColumn('team', {hidden: true}));
  await table.run(now => now.columnState.changeColumn('pay', {order: -1}));
  assert.deepEqual(table.now.headers.map(header => header.id), ['pay', 'name']);
  assert.equal(table.now.columnState.all.find(item => item.id === 'team').hidden, true);
  assert.throws(() => table.now.columnState.changeColumn('nope', {}), /Unknown column/);
});

test('selection covers the filtered rows and skips rows that cannot be selected', async () => {
  const isRowSelectable = row => row.id !== 5;
  const table = await hook(() => useTablio({rows, columns, filtering: true, selection: {isRowSelectable}}));
  await table.run(now => now.filtering.setQuery('red'));
  await table.run(now => now.selection.toggleAll());
  assert.deepEqual([...table.now.selection.selectedIds], [1, 3]);
  assert.equal(table.now.selection.allSelected, true);
  await table.run(now => now.filtering.setQuery(''));
  assert.equal(table.now.selection.someSelected, true);
  await table.run(now => now.rows[4].toggleSelected());
  assert.equal(table.now.rows[4].isSelected, false);
});

test('grouping nests rows with summaries and opens on demand', async () => {
  const aggregations = {pay: 'sum'};
  const table = await hook(() => useTablio({rows, columns, grouping: {initialGroupBy: ['team'], aggregations}}));
  assert.deepEqual(names(table.now), ['Red', 'Blue']);
  assert.equal(table.now.rows[0].aggregates.pay, 100);
  await table.run(now => now.rows[1].toggleExpanded());
  assert.deepEqual(names(table.now), ['Red', 'Blue', 'Arun', 'Kumar']);
  assert.equal(table.now.rows[2].depth, 1);
});

test('controlled state is reported and never kept by the hook', async () => {
  const sorts = [], pages = [];
  const table = await hook(({sort}) => useTablio({rows, columns, sorting: {sort, onSortChange: next => sorts.push(next)}, pagination: {page: 0, pageSize: 2, onPageChange: next => pages.push(next)}}), {sort: []});
  await table.run(now => now.headers[0].toggleSort());
  await table.run(now => now.pagination.nextPage());
  assert.deepEqual(sorts, [[{id: 'name', direction: 'asc'}]]); assert.deepEqual(pages, [1]);
  assert.deepEqual(names(table.now), ['Mina', 'Arun']);
  await table.update({sort: sorts[0]});
  assert.deepEqual(names(table.now), ['Arun', 'Bea']);
});

test('manual tables show server rows as they are and page by the server total', async () => {
  const table = await hook(() => useTablio({rows: rows.slice(0, 2), columns, manual: true, rowCount: 100, sorting: true, pagination: {initialPageSize: 2}}));
  await table.run(now => now.pagination.setPage(3));
  assert.equal(table.now.pagination.pageCount, 50);
  assert.deepEqual(names(table.now), ['Mina', 'Arun']);
  assert.equal(table.now.rows[0].index, 6);
});

test('row IDs are required and must be unique', () => {
  const Table = props => {useTablio(props); return null;};
  assert.throws(() => renderToString(h(Table, {rows: [{name: 'a'}], columns})), /need getRowId/);
  assert.throws(() => renderToString(h(Table, {rows: [{id: 1}, {id: 1}], columns})), /Duplicate row ID/);
});

test('editing parses, validates and reports one change', async () => {
  const edits = [], errors = [];
  const table = await hook(() => useTablio({rows, columns, onCellEdit: change => edits.push(change), onEditError: error => errors.push(error.message)}));
  assert.equal(table.now.editing.startEdit(rows[0], 'team'), false, 'team is not editable');
  await table.run(now => now.rows[0].getCells()[2].startEdit());
  assert.equal(table.now.rows[0].getCells()[2].isEditing, true);
  const input = table.now.editing.getInputProps();
  assert.equal(input.type, 'number'); assert.equal(input.value, '30');
  await table.run(() => input.onChange({target: {value: '45'}}));
  await table.run(now => now.editing.getInputProps().onKeyDown({key: 'Enter', preventDefault() {}}));
  assert.deepEqual(edits, [{id: 1, row: rows[0], columnId: 'pay', value: 45}]);
  assert.equal(table.now.editing.editing, null);
  await table.run(now => now.editing.startEdit(rows[1], 'name'));
  await table.run(now => {now.editing.setDraft(''); now.editing.commit();});
  assert.equal(table.now.editing.error, 'Required'); assert.deepEqual(errors, ['Required']);
  await table.run(now => now.editing.cancel());
  assert.equal(table.now.editing.editing, null); assert.equal(edits.length, 1);
});

test('an asynchronous check can be superseded, and leaves with the component', async () => {
  const signals = [], answers = [], edits = [];
  const checked = [{id: 'name', editable: true, validateAsync: (value, row, {signal}) => {signals.push(signal); return new Promise(resolve => answers.push(resolve));}}];
  const getRowId = row => row.id;
  const edit = await hook(() => useEditing({columns: checked, getRowId, onCellEdit: change => edits.push(change.value)}));
  await edit.run(now => now.startEdit(rows[0], 'name'));
  await edit.run(now => {now.setDraft('One'); now.commit();});
  assert.equal(edit.now.validating, true);
  assert.equal(edit.now.startEdit(rows[1], 'name'), false, 'a pending check is not discarded');
  await edit.run(now => now.setDraft('Two'));
  assert.equal(signals[0].aborted, true); assert.equal(edit.now.validating, false);
  await edit.run(now => now.commit());
  await edit.run(() => {answers[0](null); answers[1](null);});
  assert.deepEqual(edits, ['Two']);
  await edit.run(now => now.startEdit(rows[1], 'name'));
  await edit.run(now => now.commit());
  await act(async () => root.unmount()); root = null;
  assert.equal(signals[2].aborted, true);
});

test('small hooks work alone', async () => {
  const candidateIds = [1, 2, 3];
  const state = await hook(() => ({sort: useSorting(), select: useSelection({candidateIds, selectionMode: 'single'}), page: usePagination({rowCount: 60})}));
  await state.run(now => now.sort.toggleSort('a'));
  await state.run(now => now.sort.toggleSort('b', {multi: true}));
  await state.run(now => now.sort.toggleSort('a', {multi: true}));
  assert.deepEqual(state.now.sort.sort, [{id: 'b', direction: 'asc'}, {id: 'a', direction: 'desc'}]);
  await state.run(now => now.sort.clearSort('b')); await state.run(now => now.sort.toggleSort('a'));
  assert.deepEqual(state.now.sort.sort, []);
  await state.run(now => now.select.toggleRow(1)); await state.run(now => now.select.toggleRow(2));
  assert.deepEqual([...state.now.select.selectedIds], [2]);
  assert.equal(state.now.page.pageCount, 3);
  await state.run(now => now.page.setPageSize(10));
  assert.equal(state.now.page.pageCount, 6);
  assert.throws(() => renderToString(h(() => {usePagination({rowCount: 1, pageSize: 0}); return null;})), /pageSize/);
});

test('virtualization mounts a window, scales huge lists and handles varying heights', async () => {
  const view = await hook(({count, getRowHeight}) => useVirtualization({count, rowHeight: 20, overscan: 2, initialHeight: 200, getRowHeight}), {count: 1000});
  assert.deepEqual([view.now.start, view.now.end, view.now.totalHeight], [0, 12, 20000]);
  const element = {scrollTop: 0, clientHeight: 200};
  view.now.containerProps.ref.current = element;
  await view.run(now => now.scrollToIndex(500));
  assert.equal(element.scrollTop, 500 * 20 + 20 - 200);
  assert.ok(view.now.items.some(item => item.index === 500));
  await view.update({count: 10_000_000});
  view.now.containerProps.ref.current = element;
  await view.run(now => now.scrollToIndex(9_999_999));
  assert.ok(view.now.totalHeight <= 8_000_000 && element.scrollTop <= 8_000_000);
  const last = view.now.items.at(-1);
  assert.equal(last.index, 9_999_999); assert.ok(Math.abs(last.top + last.height - element.scrollTop - 200) < 1);
  await view.update({count: 100, getRowHeight: index => index % 2 ? 40 : undefined});
  assert.equal(view.now.totalHeight, 3000);
  assert.ok(view.now.items.length > 0, 'a shorter list never leaves an empty window');
});

test('the column helper returns ordinary columns', () => {
  const column = columnHelper();
  assert.deepEqual(column.field('pay', {header: 'Pay'}), {id: 'pay', field: 'pay', header: 'Pay'});
  assert.equal(column.computed('double', row => row.pay * 2).valueGetter({pay: 4}), 8);
});

test('hooks and components are marked for the Next.js App Router, and the entry points are not', () => {
  const source = file => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8');
  for (const file of ['components/DataGrid.js', 'components/RemoteDataGrid.js', 'components/PivotGrid.js', 'editing.js', 'hooks/useTablio.js', 'hooks/useEditing.js', 'hooks/useVirtualization.js']) assert.match(source(file), /^'use client';/, file);
  // Next.js rejects `export *` in a client entry, and servers use the pure functions.
  for (const file of ['index.js', 'headless.js', 'core.js', 'models.js']) assert.doesNotMatch(source(file), /'use client'/, file);
});
