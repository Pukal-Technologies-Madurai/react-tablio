import {test, afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import fc from 'fast-check';
const dom = new JSDOM('<div id="app"></div>', {url: 'http://localhost', pretendToBeVisual: true});
globalThis.window = dom.window; globalThis.document = dom.window.document;
globalThis.navigator ??= dom.window.navigator;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let clientWidth = 1000;
Object.defineProperty(window.HTMLElement.prototype, 'clientWidth', {configurable: true, get: () => clientWidth});
const {default: React, act} = await import('react');
const {createRoot} = await import('react-dom/client');
const {DataGrid} = await import('../src/index.js');
const {fitColumns, arrangeColumns, placeAt, screenX} = await import('../src/column-layout.js');
const h = React.createElement;
const rows = [{id: 1, name: 'Ada', team: 'A', pay: 10}, {id: 2, name: 'Ben', team: 'B', pay: 20}, {id: 3, name: 'Cy', team: 'A', pay: 30}];
const columns = [{id: 'name', header: 'Name', width: 200}, {id: 'team', header: 'Team', width: 100}, {id: 'pay', header: 'Pay', width: 100}];
const getRowId = row => row.id;
let root;
afterEach(async () => {if (root) await act(async () => root.unmount()); root = null; clientWidth = 1000;});
const mount = async props => {
  root ??= createRoot(document.getElementById('app'));
  await act(async () => root.render(h(DataGrid, {rows, columns, getRowId, ...props})));
};
const all = selector => [...document.querySelectorAll(selector)];
const header = name => all('.pg-header-cell').find(element => element.getAttribute('aria-label') === name);
const order = () => all('.pg-header-cell').map(element => element.getAttribute('aria-label'));
const width = name => parseInt(header(name).style.width);
const fire = (element, event) => act(async () => {element.dispatchEvent(event);});
const click = element => act(async () => element.click());
const press = (element, key, init = {}) => fire(element, new window.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true, ...init}));
const rightClick = name => fire(header(name), new window.MouseEvent('contextmenu', {bubbles: true, cancelable: true, button: 2, clientX: 50, clientY: 20}));
const items = () => all('[role^=menuitem]').map(element => element.textContent);
const choose = text => click(all('[role^=menuitem]').find(element => element.textContent === text));
const pointer = (element, type, clientX, clientY = 5) => {
  const event = new window.MouseEvent(type, {bubbles: true, cancelable: true, clientX, clientY, button: 0});
  Object.defineProperty(event, 'pointerId', {value: 1});
  return fire(element, event);
};

test('columns fill the grid, and resizing one keeps its left neighbours still', async () => {
  const states = [];
  await mount({onColumnStateChange: state => states.push(state)});
  assert.deepEqual(['Name', 'Team', 'Pay'].map(width), [500, 250, 250]);
  await press(header('Team').querySelector('button'), 'ArrowRight', {shiftKey: true});
  assert.deepEqual(['Name', 'Team', 'Pay'].map(width), [500, 260, 240]);
  assert.deepEqual(states.at(-1), [{id: 'name', width: 500}, {id: 'team', width: 260}]);
  // A narrow grid scrolls at the columns' own widths instead of squeezing them.
  await mount({columnState: []}); clientWidth = 300;
  await act(async () => window.dispatchEvent(new window.Event('resize')));
  assert.deepEqual(['Name', 'Team', 'Pay'].map(width), [200, 100, 100]);
});

test('restored state still fills, and fillWidth={false} keeps exact widths', async () => {
  const apiRef = {current: null};
  await mount({apiRef});
  await act(async () => apiRef.current.restoreState(JSON.parse(JSON.stringify(apiRef.current.getState()))));
  assert.equal(width('Name'), 500);
  await mount({apiRef, fillWidth: false});
  assert.deepEqual(['Name', 'Team', 'Pay'].map(width), [200, 100, 100]);
});

test('spare width is used exactly and never breaks a limit', () => {
  fc.assert(fc.property(fc.array(fc.record({width: fc.integer({min: 48, max: 400}), maxWidth: fc.option(fc.integer({min: 48, max: 500}), {nil: undefined}), fixed: fc.boolean()}), {minLength: 1, maxLength: 8}), fc.integer({min: 0, max: 3000}), (list, available) => {
    const base = fitColumns(list, 0, () => false), fitted = fitColumns(list, available, column => !column.fixed);
    fitted.items.forEach((item, index) => {
      assert.ok(item.width >= base.items[index].width && item.width <= (list[index].maxWidth ?? 2000));
      if (list[index].fixed) assert.equal(item.width, base.items[index].width);
    });
    const canGrow = fitted.items.some(item => !item.column.fixed && item.width < (item.column.maxWidth ?? 2000));
    if (available >= base.width && canGrow) assert.equal(fitted.width, available); else assert.ok(fitted.width <= Math.max(available, base.width));
  }));
});

test('leftover pixels go to another column when the last one is at its limit', () => {
  const columns = [...Array.from({length: 6}, () => ({width: 48})), {width: 48, maxWidth: 62}];
  const fitted = fitColumns(columns, 429, () => true);
  assert.equal(fitted.width, 429);
  assert.ok(fitted.items.at(-1).width <= 62);
});

test('a dragged column finds its place and the preview keeps sections apart', () => {
  const layout = fitColumns([{id: 'p', width: 50, pinned: 'left'}, {id: 'a', width: 100}, {id: 'b', width: 200}, {id: 'c', width: 100}, {id: 'r', width: 60, pinned: 'right'}], 0, () => false);
  const scroll = {left: 0, width: 600}, [, a] = layout.items;
  assert.equal(placeAt(layout, a, 50, scroll).index, 0);
  assert.deepEqual(placeAt(layout, a, 151, scroll), {index: 1, target: 'b', position: 'after'});
  assert.equal(placeAt(layout, a, 9999, scroll).index, 2);
  const preview = arrangeColumns(layout, 'a', 2);
  assert.deepEqual(preview.ordered.map(item => item.column.id), ['p', 'b', 'c', 'a', 'r']);
  assert.deepEqual(preview.items.map(item => [item.index, screenX(item, scroll)]), [[0, 0], [1, 350], [2, 50], [3, 250], [4, 540]]);
});

test('the header menu opens by right-click and keyboard, and acts on its column', async () => {
  const contextMenu = [];
  await mount({onCellContextMenu: event => contextMenu.push(event)});
  await rightClick('Team');
  assert.deepEqual(items(), ['Sort ascending', 'Sort descending', 'Pin left', 'Pin right', 'Move left', 'Move right', 'Auto size', 'Hide column']);
  assert.equal(document.activeElement.textContent, 'Sort ascending');
  await press(document.activeElement, 'ArrowDown'); await press(document.activeElement, 'ArrowDown');
  assert.equal(document.activeElement.textContent, 'Pin left');
  await press(document.activeElement, 'h');
  assert.equal(document.activeElement.textContent, 'Hide column');
  await press(document.activeElement, 'Escape');
  assert.equal(document.querySelector('[role=menu]'), null);
  assert.equal(document.activeElement, header('Team').querySelector('button'));
  await press(document.activeElement, 'ArrowDown', {altKey: true});
  await choose('Sort descending');
  assert.equal(header('Team').getAttribute('aria-sort'), 'descending');
  await rightClick('Team'); await choose('Move right');
  assert.deepEqual(order(), ['Name', 'Pay', 'Team']);
  assert.equal(document.activeElement, header('Team').querySelector('button'));
  await rightClick('Team');
  assert.equal(all('[role=menuitem]').find(element => element.textContent === 'Move right').getAttribute('aria-disabled'), 'true');
  await choose('Pin left');
  assert.deepEqual(order(), ['Team', 'Name', 'Pay']);
  await rightClick('Team'); await choose('Unpin');
  await rightClick('Name'); await choose('Hide column');
  assert.deepEqual(order(), ['Pay', 'Team']);
  await rightClick('Pay'); await choose('Show all columns');
  assert.equal(order().length, 3);
  await rightClick('Pay'); await pointer(document.body, 'pointerdown', 900);
  assert.equal(document.querySelector('[role=menu]'), null);
  assert.deepEqual(contextMenu, []);
});

test('the last visible column cannot be hidden, and the menu can be turned off', async () => {
  await mount({columnState: [{id: 'team', hidden: true}, {id: 'pay', hidden: true}], showToolbar: true});
  await rightClick('Name');
  assert.equal(all('[role=menuitem]').find(element => element.textContent === 'Hide column').getAttribute('aria-disabled'), 'true');
  await click(document.querySelector('.pg-columns-button'));
  assert.equal(document.querySelector('.pg-column-option input').disabled, true);
  await mount({enableColumnMenu: false});
  await rightClick('Name');
  assert.equal(document.querySelector('.pg-menu-button'), null);
});

test('dragging a header previews the new order, commits on drop and cancels with Escape', async () => {
  const states = [];
  await mount({fillWidth: false, onColumnStateChange: state => states.push(state)});
  const left = name => parseInt(header(name).style.left);
  await pointer(header('Name').querySelector('button'), 'pointerdown', 20);
  await pointer(window, 'pointermove', 100);
  assert.deepEqual(['Name', 'Team', 'Pay'].map(left), [100, 0, 300]);
  assert.equal(document.querySelector('.pg-drag-ghost').textContent, 'Name');
  assert.equal(states.length, 0);
  await press(window, 'Escape');
  assert.deepEqual(['Name', 'Team', 'Pay'].map(left), [0, 200, 300]);
  await pointer(window, 'pointerup', 100);
  assert.equal(states.length, 0);
  await pointer(header('Name').querySelector('button'), 'pointerdown', 20);
  await pointer(window, 'pointermove', 500); await pointer(window, 'pointerup', 500);
  assert.deepEqual(order(), ['Team', 'Pay', 'Name']);
  assert.equal(states.length, 1);
  assert.equal(document.querySelector('.pg-drag-ghost'), null);
});

test('users can group by a column, choose a summary and save both', async () => {
  const apiRef = {current: null}, groups = [];
  await mount({enableGrouping: true, showToolbar: true, apiRef, onGroupByChange: value => groups.push(value)});
  assert.match(document.querySelector('.pg-group-bar').textContent, /Drag a column here/);
  await rightClick('Team'); await choose('Group by Team');
  assert.deepEqual(groups, [['team']]);
  assert.equal(all('.pg-group').length, 2);
  assert.equal(document.querySelector('.pg-toolbar > span').textContent, '3 rows');
  await rightClick('Pay'); await choose('Summary');
  assert.deepEqual(items(), ['Back', 'Sum', 'Average', 'Minimum', 'Maximum', 'Count', 'None']);
  await choose('Average');
  assert.equal(all('.pg-group')[0].querySelectorAll('.sg-cell')[2].textContent, '20');
  const saved = JSON.parse(JSON.stringify(apiRef.current.getState()));
  assert.deepEqual([saved.groupBy, saved.aggregations], [['team'], {pay: 'avg'}]);
  await click(document.querySelector('[aria-label="Ungroup Team"]'));
  assert.equal(all('.pg-group').length, 0);
  assert.throws(() => apiRef.current.restoreState({...saved, groupBy: ['missing']}));
  await act(async () => apiRef.current.restoreState(saved));
  assert.equal(all('.pg-group').length, 2);
  // Dropping a header on the bar groups by it as well.
  const bar = document.querySelector('.pg-group-bar');
  bar.getBoundingClientRect = () => ({left: 0, right: 1000, top: 100, bottom: 140});
  await pointer(header('Name').querySelector('button'), 'pointerdown', 20); await pointer(window, 'pointermove', 60, 120);
  assert.ok(bar.classList.contains('pg-drop-target'));
  await pointer(window, 'pointerup', 60, 120);
  assert.deepEqual(groups.at(-1), ['team', 'name']);
});

test('the columns panel reorders with the keyboard and pins', async () => {
  await mount({showToolbar: true});
  await click(document.querySelector('.pg-columns-button'));
  const grip = name => document.querySelector(`[aria-label="Reorder ${name}"]`);
  await act(async () => grip('Pay').focus());
  await press(grip('Pay'), 'ArrowUp');
  assert.deepEqual(order(), ['Name', 'Pay', 'Team']);
  assert.equal(document.activeElement, grip('Pay'));
  await click(document.querySelector('[aria-label="Pin right: Name"]'));
  assert.deepEqual(all('.pg-column-option label').map(element => element.textContent), ['Pay', 'Team', 'Name']);
  await press(document.activeElement, 'Escape');
  assert.equal(document.querySelector('[role=dialog]'), null);
  assert.equal(document.activeElement, document.querySelector('.pg-columns-button'));
});
