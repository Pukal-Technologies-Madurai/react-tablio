import {test, afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
const dom = new JSDOM('<div id="app"></div>', {url: 'http://localhost', pretendToBeVisual: true});
globalThis.window = dom.window; globalThis.document = dom.window.document;
globalThis.navigator ??= dom.window.navigator;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Object.defineProperty(window.HTMLElement.prototype, 'clientWidth', {configurable: true, get: () => 1000});
const {default: React, act} = await import('react');
const {createRoot} = await import('react-dom/client');
const {DataGrid} = await import('../src/index.js');
const {FilterBuilder, defaultFilterLocale} = await import('../src/filters.js');
const {defaultLocale, fillTemplate} = await import('../src/locale.js');
const locales = await import('../src/locales.js');
const h = React.createElement;
const rows = [{id: 1, name: 'Ada', team: 'A', pay: 10}, {id: 2, name: 'Ben', team: 'B', pay: 20}, {id: 3, name: 'Cy', team: 'A', pay: 30}];
const columns = [{id: 'name', header: 'Name', width: 200, editable: true}, {id: 'team', header: 'Team', width: 100, editable: true}, {id: 'pay', header: 'Pay', width: 100}];
const getRowId = row => row.id;
let root;
afterEach(async () => {if (root) await act(async () => root.unmount()); root = null;});
const render = async element => {root ??= createRoot(document.getElementById('app')); await act(async () => root.render(element));};
const mount = props => render(h(DataGrid, {rows, columns, getRowId, ...props}));
const all = selector => [...document.querySelectorAll(selector)];
const header = name => all('.pg-header-cell').find(element => element.getAttribute('aria-label') === name);
const order = () => all('.pg-header-cell').map(element => element.getAttribute('aria-label'));
const cell = (row, col) => document.querySelector(`[data-row-index="${row}"] [aria-colindex="${col}"]`) ?? all('.sg-row')[row].querySelector(`[aria-colindex="${col}"]`);
const at = element => `${element.closest('[role=row]').getAttribute('aria-rowindex')}:${element.closest('[aria-colindex]').getAttribute('aria-colindex')}`;
const active = () => at(document.activeElement);
const press = async (element, key, init = {}) => {
  const event = new window.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true, ...init});
  await act(async () => {element.dispatchEvent(event);});
  return event;
};
const focus = element => act(async () => element.focus());
const type = (input, value) => act(async () => {
  Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(input, value);
  input.dispatchEvent(new window.Event('input', {bubbles: true}));
});
const status = () => all('[aria-live], [role=status]').map(element => element.textContent).join(' | ');

test('every ready-made language translates every string, and only known ones', () => {
  assert.deepEqual(Object.keys(locales).sort(), ['ar', 'de', 'es', 'fr', 'he', 'hi', 'ta']);
  const templates = ['rowCount', 'selectedCount', 'pageStatus'];
  for (const [code, locale] of Object.entries(locales)) {
    assert.equal(locale.code, code);
    assert.equal(locale.direction, ['ar', 'he'].includes(code) ? 'rtl' : 'ltr');
    assert.deepEqual(Object.keys(locale.grid).filter(key => !templates.includes(key)).sort(), Object.keys(defaultLocale).sort(), `${code} grid`);
    assert.deepEqual(Object.keys(locale.filters).sort(), Object.keys(defaultFilterLocale).sort(), `${code} filters`);
    assert.deepEqual(Object.keys(locale.statusBar), ['rows', 'selected', 'count', 'sum', 'average']);
    // Plain data survives JSON, so a locale can come from a server.
    assert.deepEqual(JSON.parse(JSON.stringify(locale)), locale);
    for (const text of [...Object.values(locale.grid), ...Object.values(locale.filters)].flatMap(value => typeof value === 'string' ? value : Object.values(value))) assert.ok(text.trim(), code);
    for (const key of ['rowCount', 'selectedCount']) if (locale.grid[key]) assert.match(fillTemplate(locale.grid[key], {count: 5}, code), /5|٥/);
    assert.doesNotMatch(fillTemplate(locale.grid.pageStatus, {page: 1, pages: 2}, code), /[{}]/);
  }
});

test('templates choose the plural form and format numbers for the language', () => {
  const count = {one: '{count} Zeile', other: '{count} Zeilen'};
  assert.equal(fillTemplate(count, {count: 1}, 'de'), '1 Zeile');
  assert.equal(fillTemplate(count, {count: 12345}, 'de'), '12.345 Zeilen');
  assert.equal(fillTemplate({other: '{count} x'}, {count: 1}, 'de'), '1 x');
  assert.equal(fillTemplate('{page} {unknown}', {page: 1}, 'en'), '1 {unknown}');
});

test('locale sets every visible text, and localeText still wins', async () => {
  await mount({locale: locales.de, showToolbar: true, enableRowSelection: true, pagination: true, pageSize: 2, localeText: {next: 'Vor'}});
  assert.match(document.body.textContent, /3 Zeilen/);
  assert.match(document.body.textContent, /0 ausgewählt/);
  assert.match(document.body.textContent, /Seite 1 von 2/);
  assert.match(document.body.textContent, /Vor/);
  assert.doesNotMatch(document.body.textContent, /Weiter/);
  assert.equal(document.querySelector('[role=grid], [role=treegrid]').getAttribute('aria-label'), 'Datentabelle');
  await render(h(FilterBuilder, {columns, locale: locales.ar}));
  assert.equal(document.querySelector('[dir=rtl] [role=group]').getAttribute('aria-label'), locales.ar.filters.label);
});

test('the direction comes from the prop, the locale, or the page', async () => {
  const side = () => header('Name').style;
  await mount();
  assert.equal(side().left, '0px');
  await mount({direction: 'rtl'});
  assert.equal(side().right, '0px'); assert.equal(side().left, '');
  assert.ok(document.querySelector('.pg-rtl[dir=rtl]'));
  await mount({locale: locales.he});
  assert.equal(side().right, '0px');
  await mount({locale: locales.he, direction: 'ltr'});
  assert.equal(side().left, '0px');
  await act(async () => root.unmount()); root = null;
  // jsdom does not inherit direction, so the style reaches every element directly.
  const page = document.head.appendChild(document.createElement('style'));
  page.textContent = '* {direction: rtl}';
  await mount();
  page.remove();
  assert.equal(side().right, '0px');
  const quiet = console.error; console.error = () => {};
  try {await assert.rejects(mount({direction: 'up'}), /direction must be ltr or rtl/);} finally {console.error = quiet; root = null; document.getElementById('app').replaceChildren();}
});

test('in RTL the arrow keys follow what is on screen, and menus name the physical side', async () => {
  const states = [];
  await mount({direction: 'rtl', onColumnStateChange: state => states.push(state)});
  await focus(cell(0, 1));
  await press(document.activeElement, 'ArrowLeft');
  assert.match(active(), /:2$/);
  await press(document.activeElement, 'ArrowRight');
  assert.match(active(), /:1$/);
  await press(document.activeElement, 'End');
  assert.match(active(), /:3$/);
  await press(header('Name').querySelector('button'), 'ArrowDown', {altKey: true});
  const items = () => all('[role^=menuitem]').map(element => element.textContent);
  assert.ok(items().indexOf('Pin right') < items().indexOf('Pin left'));
  // The first column is the rightmost one, so it can only move left.
  const item = text => all('[role^=menuitem]').find(element => element.textContent === text);
  assert.ok(item('Move right').disabled || item('Move right').getAttribute('aria-disabled') === 'true');
  await act(async () => item('Move left').click());
  assert.deepEqual(order(), ['Team', 'Name', 'Pay']);
  await press(header('Pay').querySelector('button'), 'ArrowDown', {altKey: true});
  await act(async () => item('Pin right').click());
  assert.equal(states.at(-1).find(state => state.id === 'pay').pinned, 'left');
  assert.equal(header('Pay').style.right, '0px');
});

test('Tab in an editor saves and moves on; an invalid value keeps the editor', async () => {
  const edits = [];
  const checked = [{...columns[0], validate: value => value ? null : 'Required'}, columns[1], columns[2]];
  await mount({columns: checked, onCellEdit: edit => edits.push(edit.value)});
  await focus(cell(0, 1));
  const start = active();
  await press(document.activeElement, 'Enter');
  await type(document.activeElement, 'Eve');
  assert.ok((await press(document.activeElement, 'Tab')).defaultPrevented);
  assert.deepEqual(edits, ['Eve']);
  assert.equal(active(), start.replace(':1', ':2'));
  await press(document.activeElement, 'Enter');
  await press(document.activeElement, 'Tab', {shiftKey: true});
  assert.equal(active(), start);
  await press(document.activeElement, 'Enter');
  await type(document.activeElement, '');
  await press(document.activeElement, 'Tab');
  assert.equal(document.activeElement.tagName, 'INPUT');
  assert.match(document.body.textContent, /Required/);
});

test('tabNavigation="exit" gives the grid one Tab stop in its body', async () => {
  await mount({enableRowSelection: true, tabNavigation: 'exit'});
  await focus(cell(0, 2));
  assert.equal((await press(document.activeElement, 'Tab')).defaultPrevented, false);
  assert.equal(all('.sg-row [tabindex="0"]').length, 1);
  assert.equal(all('.sg-row input:not([tabindex="-1"])').length, 0);
  await mount({enableRowSelection: true});
  assert.equal((await press(document.activeElement, 'Tab')).defaultPrevented, true);
});

test('Ctrl+A selects all rows, Alt+Enter opens details, and Up from the first row reaches the header', async () => {
  const selected = [];
  await mount({enableRowSelection: true, onSelectionChange: ids => selected.push([...ids]), renderDetailPanel: () => 'More'});
  await focus(cell(0, 3));
  await press(document.activeElement, 'a', {ctrlKey: true});
  await press(document.activeElement, 'a', {ctrlKey: true});
  assert.deepEqual(selected, [[1, 2, 3]]);
  await press(document.activeElement, 'Enter', {altKey: true});
  assert.match(document.body.textContent, /More/);
  assert.match(status(), /Details opened/);
  await press(document.activeElement, 'Enter', {altKey: true});
  assert.match(status(), /Details closed/);
  await press(document.activeElement, 'ArrowUp');
  assert.ok(document.activeElement.closest('[role=columnheader]'));
  // Without selection the browser keeps its own Ctrl+A.
  await mount();
  await focus(cell(0, 1));
  assert.equal((await press(document.activeElement, 'a', {ctrlKey: true})).defaultPrevented, false);
});

test('sorting is announced, also when it is cleared', async () => {
  await mount();
  assert.doesNotMatch(status(), /sorted/);
  const button = header('Name').querySelector('button');
  await act(async () => button.click());
  assert.match(status(), /Name sorted ascending/);
  await act(async () => button.click());
  assert.match(status(), /Name sorted descending/);
  await act(async () => button.click());
  assert.match(status(), /Sorting cleared/);
});

test('a drag ends where the pointer is released, even when the browser skipped the last moves', async () => {
  await mount({direction: 'rtl', fillWidth: false});
  // jsdom has no layout; the viewport is 1000 wide and starts at 0, so the start edge is x = 1000.
  const box = window.HTMLElement.prototype.getBoundingClientRect;
  window.HTMLElement.prototype.getBoundingClientRect = () => ({left: 0, right: 1000, top: 0, bottom: 300, width: 1000, height: 300});
  const pointer = (element, type, clientX) => act(async () => {
    const event = new window.MouseEvent(type, {bubbles: true, cancelable: true, clientX, clientY: 5, button: 0});
    Object.defineProperty(event, 'pointerId', {value: 1});
    element.dispatchEvent(event);
  });
  try {
    await pointer(header('Name'), 'pointerdown', 900);
    await pointer(window, 'pointermove', 890);
    await pointer(window, 'pointerup', 820);
  } finally {window.HTMLElement.prototype.getBoundingClientRect = box;}
  assert.deepEqual(order(), ['Team', 'Name', 'Pay']);
});
