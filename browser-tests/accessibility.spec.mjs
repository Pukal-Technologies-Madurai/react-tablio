import {test, expect} from '@playwright/test';
import {scanPage} from './scan.mjs';

const open = async (page, mode = 'rtl') => {
  await page.goto('/');
  await page.getByRole('combobox', {name: 'Example'}).selectOption(mode);
  await expect(page.locator('.sg-grid')).toBeVisible();
};
const header = (page, name) => page.getByRole('columnheader', {name, exact: true});
const cell = (page, column, row = 0) => page.locator(`.sg-viewport .sg-cell[aria-colindex="${column}"]`).nth(row);
const centre = async locator => {const box = await locator.boundingBox(); return [box.x + box.width / 2, box.y + box.height / 2];};
const edges = async locator => {const box = await locator.boundingBox(); return [box.x, box.x + box.width];};
/** Shows the columns between the pinned ones in full, so none is dragged or clicked where a pinned one covers it. */
const widen = async page => {
  await page.locator('.sg-grid').evaluate(element => {element.closest('div[style*="max-width"]').style.maxWidth = 'none'; window.dispatchEvent(new Event('resize'));});
  await expect(async () => expect((await edges(header(page, 'المدينة')))[0]).toBeGreaterThanOrEqual((await edges(header(page, 'الرقم')))[1] - 1)).toPass();
};
/** Index of a header, counted from 1. */
const column = locator => locator.getAttribute('aria-colindex').then(Number);
const near = (actual, expected, tolerance = 1.5) => expect(Math.abs(actual - expected)).toBeLessThan(tolerance);
const aligned = async (page, name) => {
  const head = header(page, name), [left, right] = await edges(head), [cellLeft, cellRight] = await edges(cell(page, await column(head)));
  near(left, cellLeft); near(right, cellRight);
};
const order = page => page.locator('.pg-header-cell').evaluateAll(cells => cells
  .map(item => [item.getAttribute('aria-label'), item.getBoundingClientRect().right]).sort((a, b) => b[1] - a[1]).map(([name]) => name).filter(Boolean));

test('RTL: headers stay above their cells, and pinned columns stay at their edge while scrolling', async ({page}) => {
  await open(page);
  const viewport = page.locator('.sg-viewport'), box = await viewport.boundingBox();
  for (const name of ['الاسم', 'الفريق', 'الرقم']) await aligned(page, name);
  const [, first] = await edges(header(page, 'الاسم')), [last] = await edges(header(page, 'الرقم'));
  expect(first).toBeGreaterThan(box.x + box.width / 2); expect(last).toBeLessThan(box.x + 20);
  const before = (await edges(header(page, 'الفريق')))[1];
  await viewport.evaluate(element => {element.scrollLeft = -150;});
  await expect(async () => near((await edges(header(page, 'الفريق')))[1], before + 150)).toPass();
  for (const name of ['المدينة', 'الرقم', 'الاسم']) await aligned(page, name);
  near((await edges(header(page, 'الاسم')))[1], first); near((await edges(header(page, 'الرقم')))[0], last);
  // Moving with the keyboard brings a hidden column into view.
  await viewport.evaluate(element => {element.scrollLeft = 0;});
  await cell(page, await column(header(page, 'الفريق'))).click();
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft');
  const salary = header(page, 'الراتب');
  await expect(async () => {
    const [left, right] = await edges(salary), [, pinnedRight] = await edges(header(page, 'الرقم')), [pinnedLeft] = await edges(header(page, 'الاسم'));
    expect(left).toBeGreaterThan(pinnedRight - 2); expect(right).toBeLessThan(pinnedLeft + 2);
  }).toPass();
  expect(await page.evaluate(() => document.activeElement.closest('[aria-colindex]').getAttribute('aria-colindex'))).toBe(await salary.getAttribute('aria-colindex'));
});

test('RTL: resizing, moving and the menu follow the pointer', async ({page}) => {
  await open(page); await widen(page);
  const team = header(page, 'الفريق');
  const [left, right] = await edges(team), handle = team.getByRole('separator'), [x, y] = await centre(handle);
  near(x, left, 8);
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 60, y, {steps: 4}); await page.mouse.up();
  near((await edges(team))[0], left + 60, 2); near((await edges(team))[1], right);
  const names = await order(page), start = names.indexOf('الفريق');
  expect(names[start + 1]).toBe('المدينة');
  const [fromX, fromY] = await centre(team), city = await edges(header(page, 'المدينة'));
  await page.mouse.move(fromX, fromY); await page.mouse.down(); await page.mouse.move(fromX - 30, fromY, {steps: 3}); await page.mouse.move(city[0] + 40, fromY, {steps: 8});
  await page.mouse.up();
  // WebKit can hold back animations for over half a second on a busy machine, so wait for the columns to arrive.
  await expect(async () => {
    const moved = await order(page);
    expect(moved.indexOf('المدينة')).toBeLessThan(moved.indexOf('الفريق'));
  }).toPass();
  await expect(() => aligned(page, 'المدينة')).toPass();
  await header(page, 'المدينة').getByRole('button').first().focus();
  await page.keyboard.press('Alt+ArrowDown');
  const menu = page.getByRole('menu');
  await expect(menu).toBeVisible();
  await expect(menu).toHaveCSS('direction', 'rtl');
  near((await edges(menu))[1], (await edges(header(page, 'المدينة')))[1], 24);
  await page.keyboard.press('Escape'); await expect(menu).toHaveCount(0);
});

test('RTL: the fill handle and a cell range work', async ({page}) => {
  await open(page); await widen(page);
  const index = await column(header(page, 'المدينة')), source = cell(page, index, 0);
  await source.click();
  const text = (await source.textContent()).trim(), handle = page.locator('.pg-fill-handle');
  const [x, y] = await centre(handle);
  near(x, (await edges(source))[0], 10);
  const [, targetY] = await centre(cell(page, index, 3));
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, targetY, {steps: 6}); await page.mouse.up();
  for (const row of [1, 2, 3]) await expect(cell(page, index, row)).toHaveText(text);
});

test('a grid without a direction follows the page', async ({page}) => {
  await open(page, 'rtl-inherited');
  const names = ['Name', 'Team', 'City', 'Salary'];
  await expect(async () => expect(await order(page)).toEqual(names)).toPass();
  for (const name of names) await aligned(page, name);
  const viewport = await page.locator('.sg-viewport').boundingBox();
  near((await edges(header(page, 'Name')))[1], viewport.x + viewport.width, 2);
});

test('the Arabic grid passes the accessibility scan in every theme, with its menu and panel open', async ({page}, info) => {
  test.slow();
  await open(page);
  const check = async name => {
    const scan = await scanPage(page, '.sg-grid', '.pg-filter-builder');
    expect(scan.violations.filter(violation => ['serious', 'critical'].includes(violation.impact)).map(violation => `${name}: ${violation.id} ${violation.nodes[0].target}`)).toEqual([]);
  };
  for (const theme of ['light', 'dark', 'minimal', 'enterprise', 'spreadsheet']) {
    await page.getByRole('combobox', {name: 'Grid theme'}).selectOption(theme);
    await check(theme);
    await info.attach(`rtl-${theme}`, {body: await page.screenshot(), contentType: 'image/png'});
    if (['light', 'dark'].includes(theme)) await page.screenshot({path: `.release-smoke/rtl-${theme}.png`});
  }
  await page.getByRole('combobox', {name: 'Grid theme'}).selectOption('light');
  await page.locator('.pg-columns-button').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.screenshot({path: '.release-smoke/rtl-panel.png'});
  await check('column panel');
});

test('Tab can edit a row without the mouse, and Up from the first row reaches the header', async ({page}) => {
  await open(page);
  const name = cell(page, await column(header(page, 'الاسم')));
  await name.click();
  await page.keyboard.press('Enter'); await page.keyboard.press('Control+A'); await page.keyboard.type('Leila'); await page.keyboard.press('Tab');
  await expect(name).toHaveText('Leila');
  expect(await page.evaluate(() => document.activeElement.closest('[aria-colindex]').getAttribute('aria-colindex'))).toBe(await header(page, 'الفريق').getAttribute('aria-colindex'));
  await page.keyboard.press('ArrowUp');
  expect(await page.evaluate(() => Boolean(document.activeElement.closest('[role=columnheader]')))).toBe(true);
});

test('dragging in the header never selects its text', async ({page}) => {
  await open(page);
  // Safari only knows the prefixed property. With selected text, its own drag and drop would replace moving a column.
  const values = await page.locator('.sg-header [role=columnheader]').evaluateAll(cells => cells.map(element => {const style = getComputedStyle(element); return style.webkitUserSelect ?? style.userSelect;}));
  expect([...new Set(values)]).toEqual(['none']);
});
