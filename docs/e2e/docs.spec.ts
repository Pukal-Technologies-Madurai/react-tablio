import { test, expect } from '@playwright/test';

const routes = [
  ['extension', 'Accessors, events & overlays'],
  ['charts', 'Charts connected to a grid'],
  ['worker', 'Worker sorting and filtering'],
  ['models', 'Tree, pivot & formulas'],
  ['colors', 'Dark mode & your colors'], ['controls', 'Built-in controls'], ['history', 'Editing with undo & redo'],
  ['details', 'Detail panels & row actions'], ['state', 'Save & restore grid state'],
  ['basic', 'Basic example'], ['filtering', 'Filtering & search'],
  ['selection', 'Row selection & export'], ['editing', 'Inline editing'],
  ['columns', 'Column controls'], ['grouping', 'Grouping & aggregation'],
  ['custom-cells', 'Custom cells & sparklines'], ['virtualization', 'Row virtualization'],
  ['remote', 'Remote data loading'],
  ['layout', 'Column groups & pinned rows'], ['async-validation', 'Asynchronous validation'],
  ['custom-editors', 'Custom editors & labelled options'],
  ['excel-print', 'Excel, print & PDF'], ['filter-builder', 'Filter builder'], ['batch-editing', 'Batch editing'],
  ['conditional-formatting', 'Conditional formatting'], ['fill-reorder', 'Fill handle & row dragging'],
  ['headless', 'Headless table'], ['plugins', 'Plugins'], ['custom-rendering', 'Custom rendering & reusable editors'],
];

test('home renders the package and source tabs', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('better data');
  await expect(page.getByRole('grid', { name: 'Employee directory' })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('overview-desktop.png'), fullPage: true });
  await page.getByRole('button', { name: 'View code' }).click();
  await expect(page.getByLabel('BasicExample.tsx source code')).toContainText('export default function BasicExample');
  await page.getByRole('button', { name: 'columns.tsx', exact: true }).click();
  await expect(page.getByLabel('columns.tsx source code')).toContainText('GridColumn');
  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByText('Page 2 of 4')).toBeVisible();
  expect(errors).toEqual([]);
});

for (const [id, title] of routes) {
  test(`${title} mounts without runtime errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    // The headless example is an ordinary table, by design.
    const preview = page.locator(id === 'headless' ? '.headless-table' : '.sg-grid').first();
    await page.goto(`/#/examples/${id}`);
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    await expect(preview).toBeVisible();
    if (id === 'remote') await expect(page.getByText('Olivia Rhye 1', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'View code' }).click();
    await expect(page.locator('.code-block')).toBeVisible();
    await page.getByRole('button', { name: 'Preview', exact: true }).click();
    await expect(preview).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('search navigation, empty results, and back navigation', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Search documentation/ }).click();
  await page.getByRole('textbox', { name: 'Search pages' }).fill('no-match-page');
  await expect(page.getByText('No pages found.', { exact: false })).toBeVisible();
  await page.getByRole('textbox', { name: 'Search pages' }).fill('editing');
  await page.getByRole('dialog').getByRole('link', { name: /Inline editing/ }).click();
  await expect(page.getByRole('heading', { name: 'Inline editing', exact: true })).toBeVisible();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('better data');
});

test('a third-party date picker works as a cell editor', async ({ page }) => {
  await page.goto('/#/examples/custom-editors');
  const feedback = page.locator('.demo-feedback');
  const open = () => page.locator('.sg-viewport .sg-row').first().getByRole('gridcell').nth(1).dblclick();
  await open();
  await page.getByRole('gridcell', { name: /March 8th, 2026/ }).click();
  await expect(page.getByRole('alert')).toContainText('not a Sunday');
  await expect(feedback).toHaveText('Nothing saved yet.');
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByRole('gridcell', { name: '4 Mar 2026', exact: true })).toBeVisible();
  await open();
  await page.getByRole('gridcell', { name: /March 10th, 2026/ }).click();
  await expect(feedback).toHaveText('Saved due: "2026-03-10"');
  await expect(page.locator('.react-datepicker')).toHaveCount(0);
});

test('real browser filtering, editing, CSV export, and deep scrolling', async ({ page }) => {
  await page.goto('/#/examples/filtering');
  await page.getByRole('combobox', { name: 'Department', exact: true }).selectOption('Engineering');
  await page.getByLabel('Active only').check();
  await expect(page.getByText('6 rows', { exact: true })).toBeVisible();
  await page.getByLabel('Search employees').fill('Phoenix');
  await expect(page.getByText('1 rows', { exact: true })).toBeVisible();
  await page.goto('/#/examples/editing');
  await page.getByRole('gridcell', { name: '$68,000', exact: true }).dblclick();
  await page.getByRole('textbox', { name: 'Edit Salary' }).fill('-10');
  await page.getByRole('textbox', { name: 'Edit Salary' }).press('Enter');
  await expect(page.getByRole('alert')).toContainText('nonnegative');
  await page.getByRole('textbox', { name: 'Edit Salary' }).fill('92000');
  await page.getByRole('textbox', { name: 'Edit Salary' }).press('Enter');
  await expect(page.getByRole('gridcell', { name: '$92,000', exact: true })).toBeVisible();
  await page.goto('/#/examples/selection');
  await page.getByLabel('Select row 1', { exact: true }).check();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export selected to CSV' }).click();
  expect((await download).suggestedFilename()).toBe('react-tablio-employees.csv');
  await page.goto('/#/examples/virtualization');
  await page.getByRole('combobox', { name: 'Dataset size' }).selectOption('100000');
  await page.getByRole('button', { name: 'Last row' }).click();
  await expect(page.getByRole('gridcell', { name: '100000', exact: true })).toBeVisible();
  expect(await page.locator('.sg-row').count()).toBeLessThan(30);
});

test('mobile navigation and grid stay inside the page', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: testInfo.outputPath('overview-mobile.png'), fullPage: true });
  await page.getByRole('button', { name: 'Open navigation', exact: true }).click();
  await page.getByRole('navigation', { name: 'Documentation navigation' }).getByRole('link', { name: 'Filtering & search' }).click();
  await expect(page.getByRole('heading', { name: 'Filtering & search' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open navigation', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'View code' }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: testInfo.outputPath('source-mobile.png'), fullPage: true });
});

test('column groups, pinned rows, and asynchronous validation work', async ({ page }) => {
  await page.goto('/#/examples/layout');
  const revenue = page.getByRole('button', { name: 'Revenue' });
  await expect(page.getByRole('columnheader', { name: 'Q1' })).toHaveCount(0);
  await revenue.click();
  await expect(page.getByRole('columnheader', { name: 'Q1' })).toBeVisible();
  await page.getByLabel('Search regions').fill('Coastal');
  await expect(page.getByRole('gridcell', { name: 'North', exact: true })).toHaveCount(0);
  await expect(page.getByRole('gridcell', { name: 'All regions' })).toBeVisible();
  await page.goto('/#/examples/async-validation');
  await page.getByRole('gridcell', { name: 'ATLAS' }).dblclick();
  const editor = page.getByRole('textbox', { name: 'Edit Project code' });
  await editor.fill('admin');
  await editor.press('Enter');
  await expect(page.getByRole('alert')).toContainText('reserved');
  await editor.fill('apollo');
  await editor.press('Enter');
  await expect(page.getByRole('gridcell', { name: 'APOLLO' })).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('gridcell', { name: 'ATLAS' })).toBeVisible();
});

test('guide, API, and unknown URLs resolve correctly', async ({ page }) => {
  await page.goto('/#/getting-started');
  await expect(page.getByRole('heading', { name: 'Start with a few rows.' })).toBeVisible();
  await page.goto('/#/api');
  await expect(page.getByRole('heading', { name: 'The building blocks.' })).toBeVisible();
  await page.goto('/#/features');
  await expect(page.getByRole('heading', { name: 'What React Tablio supports.' })).toBeVisible();
  await expect(page.locator('.coverage-table tbody tr')).toHaveCount(64);
  await page.goto('/#/does-not-exist');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

test('chart selection filters the grid and worker search resolves', async ({page}) => {
  await page.goto('/#/examples/charts');
  await page.getByRole('button', {name: /Design:/}).first().click();
  await expect(page.getByText('Showing Design')).toBeVisible();
  await expect(page.getByRole('grid', {name: 'Chart selection results'})).toBeVisible();
  await page.goto('/#/examples/worker');
  await page.getByRole('searchbox', {name: 'Search records'}).fill('Record 19999');
  await expect(page.getByRole('status')).toContainText('1 matching rows');
  await expect(page.getByRole('gridcell', {name: 'Record 19999'})).toBeVisible();
});

test('nested values, localized search and retry overlay work', async ({page}) => {
  await page.goto('/#/examples/extension');
  await expect(page.getByRole('gridcell', {name: 'Asha'})).toBeVisible();
  await expect(page.getByRole('gridcell', {name: '$126.00'})).toBeVisible();
  await page.getByRole('searchbox', {name: 'Find orders'}).fill('Mina');
  await expect(page.getByRole('gridcell', {name: 'Mina'})).toBeVisible();
  await expect(page.getByRole('gridcell', {name: 'Asha'})).not.toBeVisible();
  await page.getByRole('button', {name: 'Show error'}).click();
  await expect(page.getByRole('alert')).toContainText('Orders could not load');
  await page.getByRole('button', {name: 'Try again'}).click();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('built-in controls theme and mobile full screen work in the documentation shell', async ({page}, testInfo) => {
  await page.setViewportSize({width: 390, height: 844});
  await page.goto('/#/examples/controls');
  await page.getByRole('button', {name: 'Toggle theme'}).click();
  await expect(page.locator('.sg-grid')).toHaveCSS('background-color', 'rgb(24, 33, 45)');
  await page.getByRole('button', {name: 'Full screen', exact: true}).click();
  const box = await page.locator('.sg-grid').boundingBox();
  expect(box?.width).toBe(390);
  expect(box?.x).toBe(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('.sg-grid')).not.toHaveClass(/pg-fullscreen/);
  const gridBounds = await page.locator('.sg-grid').boundingBox();
  for (const control of await page.locator('.pg-pagination button,.pg-pagination select').all()) {
    const bounds = await control.boundingBox();
    expect(bounds!.x).toBeGreaterThanOrEqual(gridBounds!.x);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(gridBounds!.x + gridBounds!.width);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({path: testInfo.outputPath('controls-mobile-dark.png'), fullPage: true});
});

test('the overview grid fills its card, lines up its headers and opens a column menu', async ({ page }, testInfo) => {
  await page.goto('/');
  const card = page.locator('#live-example'), header = card.getByRole('columnheader', { name: 'Role', exact: true });
  await header.scrollIntoViewIfNeeded();
  // The label and the cell text below it start at the same place.
  const textLeft = (selector: string) => card.locator(selector).first().evaluate(element => {
    const range = document.createRange(); range.selectNodeContents(element); return range.getBoundingClientRect().left;
  });
  expect(Math.abs(await textLeft('.pg-header-cell[aria-label="Role"] .pg-header-label') - await textLeft('.sg-viewport .sg-cell[aria-colindex="2"]'))).toBeLessThan(1);
  const last = (await card.getByRole('columnheader', { name: 'Salary', exact: true }).boundingBox())!, grid = (await card.locator('.sg-grid').boundingBox())!;
  expect(grid.x + grid.width - last.x - last.width).toBeLessThan(20);
  await header.click({ button: 'right' });
  await expect(page.getByRole('menuitem', { name: 'Hide column' })).toBeVisible();
  await page.waitForTimeout(250);
  await page.screenshot({ path: testInfo.outputPath('overview-menu.png') });
  await page.keyboard.press('Escape');
  await card.getByRole('button', { name: 'Columns' }).click();
  await page.waitForTimeout(250);
  await page.screenshot({ path: testInfo.outputPath('overview-panel.png') });
});

test('the version menu opens the same page in an older version and back', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/#/examples/columns');
  await page.getByRole('button', { name: /Choose another version/ }).click();
  await page.screenshot({ path: testInfo.outputPath('version-menu.png') });
  await page.getByRole('link', { name: /v0\.5\.0/ }).click();
  await expect(page).toHaveURL(/\/v\/0\.5\.0\/index\.html#\/examples\/columns$/);
  const bar = page.getByRole('complementary', { name: 'Documentation version' });
  await expect(bar).toContainText('v0.5.0');
  await expect(page.getByRole('grid', { name: 'Customizable columns' })).toBeVisible();
  // The old page runs the old package: its Columns control was still a disclosure.
  await expect(page.locator('summary', { hasText: /^Columns$/ })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('archive.png') });
  await page.getByRole('navigation', { name: 'Documentation navigation' }).getByRole('link', { name: 'Excel, print & PDF' }).click();
  await bar.getByRole('link', { name: /Go to the latest version/ }).click();
  await expect(page).toHaveURL(/4173\/(index\.html)?#\/examples\/excel-print$/);
  await page.goto('/v/0.2.0-beta.1/index.html#/examples/basic');
  await expect(page.getByRole('grid').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('release notes list every version and run the new examples', async ({ page }, testInfo) => {
  await page.goto('/#/releases');
  await expect(page.getByRole('heading', { level: 1, name: 'Release notes' })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('releases.png') });
  await page.getByRole('main').getByRole('link', { name: 'v0.6.0', exact: true }).click();
  await expect(page.locator('.headless-table')).toBeVisible();
  await expect(page.locator('.release-example')).toHaveCount(3);
  await expect(page.locator('.release-example .sg-grid').last()).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('release.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: /Choose another version/ }).click();
  await expect(page.getByRole('link', { name: /v0\.5\.0/ })).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: testInfo.outputPath('version-mobile.png') });
});

test('a header dropped on the group bar groups the rows', async ({ page }, testInfo) => {
  await page.goto('/#/examples/basic');
  const header = (name: string) => page.getByRole('columnheader', { name, exact: true });
  const bar = page.getByRole('group', { name: 'Group by', exact: true });
  await expect(bar).toContainText('Drag a column here to group rows');
  await bar.scrollIntoViewIfNeeded();
  const from = (await header('Department').boundingBox())!, to = (await bar.boundingBox())!;
  await page.mouse.move(from.x + 40, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + 160, to.y + to.height / 2, { steps: 10 });
  await page.screenshot({ path: testInfo.outputPath('group-drag.png') });
  await page.mouse.up();
  await page.getByRole('button', { name: /Engineering \(\d+\)/ }).click();
  await expect(page.getByText('Phoenix Baker')).toBeVisible();
  // A second level from the header menu, and a total from the same menu.
  await header('Status').click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Group by Status' }).click();
  await header('Salary').click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Summary' }).click();
  await page.getByRole('menuitemcheckbox', { name: 'Average' }).click();
  await expect(header('Salary')).toContainText('Average');
  await page.waitForTimeout(250);
  await page.screenshot({ path: testInfo.outputPath('grouped.png') });
  await page.getByRole('button', { name: 'Ungroup Department' }).click();
  await page.getByRole('button', { name: 'Ungroup Status' }).click();
  await expect(page.getByText('Page 1 of 4')).toBeVisible();
});

test('every version has the version menu and can reach every other version', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  const versions = ['0.6.0', '0.5.1', '0.5.0', '0.2.0-beta.1'];
  const urlOf = (version: string) => version === '0.6.0' ? '/index.html' : `/v/${version}/index.html`;
  for (const from of versions) for (const to of versions.filter(version => version !== from)) {
    await page.goto(`${urlOf(from)}#/examples/editing`);
    const button = page.getByRole('button', { name: `Version ${from}. Choose another version` });
    await button.click();
    await page.getByRole('banner').getByRole('link', { name: new RegExp(`^v${to.replaceAll('.', '\\.')}`) }).click();
    await expect(page.getByRole('button', { name: `Version ${to}. Choose another version` })).toBeVisible();
    expect(new URL(page.url()).pathname + new URL(page.url()).hash).toBe(`${urlOf(to)}#/examples/editing`.replace(/^\/index\.html/, new URL(page.url()).pathname));
    await expect(page.getByRole('grid').first()).toBeVisible();
  }
  // Moving around inside an old version keeps the menu and updates its links.
  await page.goto('/v/0.5.0/index.html#/examples/editing');
  const button = page.getByRole('button', { name: /Choose another version/ });
  await page.getByRole('navigation', { name: 'Documentation navigation' }).getByRole('link', { name: 'Row selection' }).or(page.getByRole('navigation').getByRole('link', { name: 'Selection & export' })).first().click();
  await button.click();
  await expect(page.getByRole('link', { name: /^v0\.2\.0-beta\.1/ })).toHaveAttribute('href', /0\.2\.0-beta\.1\/index\.html#\/examples\/selection$/);
  await page.waitForTimeout(200);
  await page.screenshot({ path: testInfo.outputPath('old-menu.png') });
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await page.setViewportSize({ width: 390, height: 844 });
  await button.click();
  await expect(page.getByRole('link', { name: /^v0\.6\.0/ })).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  expect(errors).toEqual([]);
});

test('the colors example recolors the grid, and the guide shows every ready-made set', async ({ page }, testInfo) => {
  await page.goto('/#/examples/colors');
  const grid = page.locator('.sg-grid');
  await expect(grid).toHaveCSS('background-color', 'rgb(13, 27, 22)');
  await expect(grid).toHaveCSS('color', 'rgb(226, 242, 234)');
  await page.screenshot({ path: testInfo.outputPath('colors-dark.png'), fullPage: true });
  await page.getByRole('button', { name: 'violet' }).click();
  await expect(grid).toHaveCSS('background-color', 'rgb(22, 18, 36)');
  await page.getByRole('combobox', { name: 'Mode' }).selectOption('light');
  await expect(grid).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await page.getByLabel('Background').fill('#fff7d6');
  await expect(grid).toHaveCSS('background-color', 'rgb(255, 247, 214)');
  await page.screenshot({ path: testInfo.outputPath('colors-light.png'), fullPage: true });
  await page.goto('/#/theming');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dark mode & colors');
  await expect(page.locator('.sg-grid')).toHaveCount(12);
  await expect(page.locator('.sg-grid .pg-group').first()).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('theming.png'), fullPage: true });
});
