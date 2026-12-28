import {test, expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(async ({page}) => {
  await page.goto('/');
  await page.getByRole('combobox', {name: 'Example'}).selectOption('business');
});
const cell = (page, row, column) => page.locator(`.sg-viewport [data-pg-row="${row}"] [aria-colindex="${column}"]`);
const center = async locator => {const box = await locator.boundingBox(); return [box.x + box.width / 2, box.y + box.height / 2];};

test('dragging the fill handle continues a series', async ({page}) => {
  await cell(page, 0, 3).click(); await cell(page, 1, 3).click({modifiers: ['Shift']});
  await page.mouse.move(...await center(page.locator('.pg-fill-handle'))); await page.mouse.down();
  await page.mouse.move(...await center(cell(page, 4, 3)), {steps: 5});
  await expect(page.locator('.pg-fill-preview')).toHaveCount(3);
  await page.mouse.up();
  await expect(page.locator('.pg-fill-preview')).toHaveCount(0);
  await expect(cell(page, 4, 3)).toHaveText('50');
  await cell(page, 5, 3).click();
  await page.mouse.move(...await center(page.locator('.pg-fill-handle'))); await page.mouse.down();
  await page.mouse.move(...await center(cell(page, 3, 3)), {steps: 5}); await page.mouse.up();
  await expect(cell(page, 3, 3)).toHaveText('60'); await expect(cell(page, 2, 3)).toHaveText('30');
});

test('rows drag into place, scroll the grid at its edge and cancel with Escape', async ({page}) => {
  const handle = name => page.getByRole('button', {name, exact: true});
  await page.mouse.move(...await center(handle('Move row 1'))); await page.mouse.down();
  const [x, y] = await center(cell(page, 2, 2));
  await page.mouse.move(x, y + 8, {steps: 5});
  await expect(page.locator('.pg-row-drop-after')).toHaveCount(1);
  await page.mouse.up();
  await expect(cell(page, 2, 2)).toHaveText('Order 1'); await expect(cell(page, 0, 2)).toHaveText('Order 2');

  await page.mouse.move(...await center(handle('Move row 2'))); await page.mouse.down();
  const viewport = page.locator('.sg-viewport'), box = await viewport.boundingBox();
  await page.mouse.move(x, box.y + box.height - 24, {steps: 5});
  await expect.poll(() => viewport.evaluate(element => element.scrollTop)).toBeGreaterThan(600);
  await page.keyboard.press('Escape'); await page.mouse.up();
  await viewport.evaluate(element => {element.scrollTop = 0;});
  await expect(cell(page, 0, 2)).toHaveText('Order 2');
});

test('the filter builder filters the grid', async ({page}) => {
  await page.getByRole('button', {name: 'Add condition'}).click();
  await expect(page.getByRole('combobox', {name: 'Column', exact: true})).toBeFocused();
  await page.getByRole('combobox', {name: 'Column', exact: true}).selectOption('State');
  await expect(page.getByText('200 rows', {exact: true})).toBeVisible();
  await page.getByRole('checkbox', {name: 'Paid'}).check();
  await expect(page.getByText('100 rows', {exact: true})).toBeVisible();
});

test('workbooks round trip through the browser compressor', async ({page}) => {
  await page.getByRole('button', {name: 'Check Excel'}).click();
  await expect(page.locator('output')).toHaveText('Excel 201 rows, last Order 200 2000 Paid');
});

test('printing sends every row to the print dialog and removes its frame', async ({page}) => {
  // Headless browsers have no dialog, so record the document and finish as the dialog would.
  await page.evaluate(() => {
    const observer = new MutationObserver(records => {
      for (const frame of records.flatMap(record => [...record.addedNodes]).filter(node => node.tagName === 'IFRAME')) {
        frame.addEventListener('load', () => {}, true);
        const run = frame.onload;
        frame.onload = event => {
          frame.contentWindow.print = () => {window.printedRows = frame.contentDocument.querySelectorAll('tbody tr').length; frame.contentWindow.dispatchEvent(new Event('afterprint'));};
          run.call(frame, event);
        };
      }
    });
    observer.observe(document.body, {childList: true});
  });
  await page.getByRole('button', {name: 'Print', exact: true}).click();
  await expect(page.locator('output')).toHaveText('Printed');
  expect(await page.evaluate(() => window.printedRows)).toBe(200);
  await expect(page.locator('iframe')).toHaveCount(0);
});

for (const theme of ['light', 'dark', 'minimal', 'enterprise', 'spreadsheet']) test(`${theme} theme has no serious accessibility violations`, async ({page}, testInfo) => {
  await page.getByRole('combobox', {name: 'Grid theme'}).selectOption(theme);
  await page.getByRole('button', {name: 'Add condition'}).click();
  await page.getByRole('checkbox', {name: 'Select row 2'}).check();
  await cell(page, 3, 3).click();
  await cell(page, 5, 3).hover();
  await page.screenshot({path: testInfo.outputPath(`${theme}.png`)});
  const result = await new AxeBuilder({page}).include('.sg-grid').include('.pg-filter-builder').analyze();
  expect(result.violations.filter(item => ['serious', 'critical'].includes(item.impact)).map(item => `${item.id}: ${item.nodes[0].html} ${item.nodes[0].failureSummary}`)).toEqual([]);
});
