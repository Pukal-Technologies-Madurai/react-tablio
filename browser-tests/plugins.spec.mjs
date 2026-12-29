import {test, expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const open = async (page, mode) => {await page.goto('/'); await page.getByRole('combobox', {name: 'Example'}).selectOption(mode);};
const cell = (page, row, column) => page.locator(`.sg-viewport [data-pg-row="${row}"] [aria-colindex="${column}"]`);

test('the status bar follows the selected range and the grid keeps its height', async ({page}) => {
  await open(page, 'plugins');
  const footer = page.locator('.pg-status-bar'), grid = page.locator('.sg-grid');
  await expect(footer).toHaveText('Rows: 200');
  await cell(page, 1, 2).click(); await cell(page, 3, 2).click({modifiers: ['Shift']});
  await expect(footer).toHaveText('Rows: 200Count: 3Sum: 6Average: 2');
  const outer = await grid.boundingBox(), paging = await page.locator('.pg-pagination').boundingBox();
  expect(outer.height).toBeCloseTo(400, 1);
  expect(Math.abs(paging.y + paging.height - (outer.y + outer.height))).toBeLessThanOrEqual(2);
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') await page.getByRole('button', {name: 'Toggle theme'}).click();
    const {violations} = await new AxeBuilder({page}).include('.sg-grid').analyze();
    expect(violations.filter(({impact}) => ['serious', 'critical'].includes(impact))).toEqual([]);
  }
});

test('the view is restored after a reload', async ({page}) => {
  await open(page, 'plugins');
  await page.locator('[data-pg-column=name] button').first().click(); await page.locator('[data-pg-column=name] button').first().click();
  await expect(cell(page, 0, 1)).toHaveText('Item 99');
  await open(page, 'plugins');
  await expect(cell(page, 0, 1)).toHaveText('Item 99');
  await expect(page.locator('[data-pg-column=name]')).toHaveAttribute('aria-sort', 'descending');
});

test('a registered editor saves its raw value and returns focus to the cell', async ({page}) => {
  await open(page, 'plugins');
  await cell(page, 0, 2).dblclick();
  const slider = page.getByRole('slider', {name: 'Edit Score'});
  await slider.press('ArrowRight'); await slider.press('ArrowRight'); await slider.press('Enter');
  await expect(slider).toHaveCount(0);
  await expect(cell(page, 0, 2)).toHaveText('2'); await expect(cell(page, 0, 2)).toBeFocused();
});

test('the headless hooks show a million rows with few elements', async ({page}) => {
  await open(page, 'headless');
  await page.getByRole('button', {name: 'Last row'}).click();
  const list = page.getByTestId('list'), last = page.getByText('Row 999999', {exact: true});
  await expect(last).toBeInViewport({ratio: .9});
  expect(await list.locator('.list-item').count()).toBeLessThan(40);
  await page.getByRole('button', {name: /^Sort/}).click(); await page.getByRole('button', {name: /^Sort/}).click();
  await page.getByRole('button', {name: 'First row'}).click();
  await expect(last).toBeInViewport({ratio: .9});
});
