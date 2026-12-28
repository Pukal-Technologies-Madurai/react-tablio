import {test, expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const open = async page => {
  await page.goto('/');
  await page.getByRole('combobox', {name: 'Example'}).selectOption('columns');
  await expect(page.locator('.sg-grid')).toBeVisible();
};
const header = (page, name) => page.getByRole('columnheader', {name, exact: true});
const order = page => page.locator('.pg-header-cell').evaluateAll(cells => cells.map(cell => cell.getAttribute('aria-label')));
const centre = async locator => {const box = await locator.boundingBox(); return [box.x + box.width / 2, box.y + box.height / 2];};
const checkAxe = async page => {
  // Colors are only final once the opening animation has finished.
  await page.waitForTimeout(250);
  const scan = await new AxeBuilder({page}).include('.sg-grid').analyze();
  expect(scan.violations.filter(violation => ['serious', 'critical'].includes(violation.impact))).toEqual([]);
};

test('columns and row lines reach the right edge of the grid', async ({page}) => {
  await open(page);
  const edge = await page.locator('.sg-viewport').evaluate(element => element.getBoundingClientRect().left + element.clientWidth);
  const right = async locator => {const box = await locator.boundingBox(); return box.x + box.width;};
  expect(Math.abs(await right(header(page, 'Salary')) - edge)).toBeLessThan(1);
  expect(Math.abs(await right(page.locator('.sg-viewport .sg-cell[aria-colindex="4"]').first()) - edge)).toBeLessThan(1);
  await page.setViewportSize({width: 1000, height: 900});
  await expect(async () => {
    const next = await page.locator('.sg-viewport').evaluate(element => element.getBoundingClientRect().left + element.clientWidth);
    expect(Math.abs(await right(header(page, 'Salary')) - next)).toBeLessThan(1);
  }).toPass();
  // A resized column's edge follows the pointer even while the others stretch.
  const handle = page.getByRole('separator', {name: 'Resize Team'}), [x, y] = await centre(handle);
  const start = await right(header(page, 'Team'));
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 50, y, {steps: 4});
  expect(Math.abs(await right(header(page, 'Team')) - (start - 50))).toBeLessThan(1.5);
  await page.mouse.up();
});

test('the header menu opens at the pointer, escapes a clipped card and stays accessible', async ({page}, info) => {
  await open(page);
  await header(page, 'Team').click({button: 'right'});
  const menu = page.getByRole('menu', {name: 'Column menu: Team'});
  await expect(menu).toBeVisible();
  await page.waitForTimeout(250);
  const point = await centre(header(page, 'Team')), box = await menu.boundingBox();
  expect(Math.abs(box.x - point[0])).toBeLessThan(3);
  const last = menu.getByRole('menuitem').last();
  await last.scrollIntoViewIfNeeded();
  // Whatever is painted at the item is the item itself, not the page around the card.
  const [x, y] = await centre(last);
  expect(await page.evaluate(([left, top]) => document.elementFromPoint(left, top)?.closest('[role=menu]') !== null, [x, y])).toBe(true);
  await checkAxe(page);
  await page.screenshot({path: info.outputPath('menu.png')});
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await expect(header(page, 'Team').getByRole('button', {name: 'Team', exact: true})).toBeFocused();
  // The visible button works too, and a second click closes the menu.
  await header(page, 'City').hover();
  const button = page.getByRole('button', {name: 'Column menu: City'});
  await button.click(); await expect(page.getByRole('menu')).toBeVisible();
  await button.click(); await expect(page.getByRole('menu')).toHaveCount(0);
  await page.getByRole('button', {name: 'Toggle theme'}).click();
  await header(page, 'City').click({button: 'right'});
  await checkAxe(page);
});

test('dragging a header moves the other columns smoothly before the drop', async ({page}, info) => {
  await open(page);
  const [x, y] = await centre(header(page, 'Name')), target = await centre(header(page, 'City'));
  const start = (await header(page, 'Team').boundingBox()).x;
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(target[0], target[1], {steps: 10});
  const animated = await page.evaluate(() => document.getAnimations().filter(animation => animation.effect.target?.matches?.('.sg-cell, .pg-header-cell')).length);
  expect(animated).toBeGreaterThan(5);
  await expect(page.locator('.pg-drag-ghost')).toHaveText('Name');
  await expect(async () => {expect((await header(page, 'Team').boundingBox()).x).toBeLessThan(start - 100);}).toPass();
  await page.screenshot({path: info.outputPath('drag.png')});
  await page.mouse.up();
  await expect(async () => {expect(await order(page)).toEqual(['Team', 'City', 'Name', 'Salary']);}).toPass();
  // Header and cells stay aligned once everything has settled.
  await expect(async () => {
    const top = await header(page, 'Name').boundingBox(), cell = await page.locator('.sg-viewport .sg-cell[aria-colindex="3"]').first().boundingBox();
    expect(Math.abs(top.x - cell.x)).toBeLessThan(1);
  }).toPass();
});

test('dropping a header on the group bar groups rows and shows the summary', async ({page}, info) => {
  await open(page);
  const from = await centre(header(page, 'Team')), bar = page.getByRole('group', {name: 'Group by'}), to = await centre(bar);
  await page.mouse.move(...from); await page.mouse.down(); await page.mouse.move(...to, {steps: 8});
  await expect(bar).toHaveClass(/pg-drop-target/);
  await page.mouse.up();
  await expect(page.getByRole('row', {name: /Design \(20\)/})).toContainText('$78,500');
  await page.getByRole('button', {name: /Engineering \(20\)/}).click();
  await expect(page.getByRole('gridcell', {name: 'Person 2', exact: true})).toBeVisible();
  await checkAxe(page);
  await page.screenshot({path: info.outputPath('grouped.png')});
  await page.getByRole('button', {name: 'Ungroup Team'}).click();
  await expect(page.locator('.pg-group')).toHaveCount(0);
});

test('the columns panel reorders by dragging and toggles visibility', async ({page}, info) => {
  await open(page);
  await page.getByRole('button', {name: 'Columns', exact: true}).click();
  const panel = page.getByRole('dialog', {name: 'Columns'});
  await checkAxe(page);
  const from = await centre(panel.getByRole('button', {name: 'Reorder Salary'})), to = await centre(panel.getByRole('button', {name: 'Reorder Name'}));
  await page.mouse.move(...from); await page.mouse.down(); await page.mouse.move(...to, {steps: 10});
  await page.screenshot({path: info.outputPath('panel.png')});
  await page.mouse.up();
  await expect(async () => {expect(await order(page)).toEqual(['Salary', 'Name', 'Team', 'City']);}).toPass();
  await panel.getByRole('checkbox', {name: 'Team'}).click();
  await expect(header(page, 'Team')).toHaveCount(0);
  await page.locator('h1').click();
  await expect(panel).toHaveCount(0);
});

test('reduced motion turns animations off', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await open(page);
  await header(page, 'Team').click({button: 'right'});
  await page.getByRole('menuitem', {name: 'Move left'}).click();
  expect(await order(page)).toEqual(['Team', 'Name', 'City', 'Salary']);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});
