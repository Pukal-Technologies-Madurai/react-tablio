import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page } from '@playwright/test';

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
  ['remote-tree', 'Tree data from the server'], ['remote-groups', 'Grouping on the server'], ['remote-pivot', 'Pivot on the server'],
  ['live-updates', 'Live updates'], ['optimistic-editing', 'Optimistic editing'], ['remote-details', 'Details from the server'],
  ['localization', 'Languages & right to left'], ['keyboard', 'Keyboard only'],
  ['inventory', 'Inventory list'], ['million-rows', 'One million rows'],
  ['headless', 'Headless table'], ['plugins', 'Plugins'], ['custom-rendering', 'Custom rendering & reusable editors'],
];

const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test('the landing page runs live tables without errors', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tables people want to read.');
  // The headline is a column that can be resized, also from the keyboard.
  const handle = page.getByRole('separator', { name: 'Resize the headline columns' });
  await handle.focus(); await page.keyboard.press('End');
  await expect(handle).toHaveAttribute('aria-valuenow', '66');
  const prices = page.getByRole('grid', { name: 'Live prices' });
  await prices.scrollIntoViewIfNeeded();
  const before = await prices.innerText();
  await expect.poll(() => prices.innerText()).not.toBe(before);
  await page.getByRole('button', { name: 'Pause prices' }).click();
  const paused = await prices.innerText();
  await page.waitForTimeout(1200);
  expect(await prices.innerText()).toBe(paused);
  const league = page.getByRole('grid', { name: 'League' });
  await page.getByRole('button', { name: 'Most goals' }).scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: 'Most goals' }).click();
  await expect(league.getByRole('columnheader', { name: 'For' })).toHaveAttribute('aria-sort', 'descending');
  const ads = page.getByRole('grid', { name: 'Classified ads' });
  await ads.getByRole('gridcell', { name: '$95' }).dblclick();
  await ads.getByLabel('Edit Price').fill('0');
  await page.keyboard.press('Enter');
  await expect(ads.getByRole('alert')).toContainText('above 0');
  await ads.getByLabel('Edit Price').fill('80');
  await page.keyboard.press('Enter');
  await expect(ads.getByRole('gridcell', { name: '$80' })).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(ads.getByRole('gridcell', { name: '$95' })).toBeVisible();
  await page.getByRole('button', { name: 'Music chart' }).click();
  await expect(page.getByRole('grid', { name: 'Music chart' })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('landing.png') });
  expect(errors).toEqual([]);
});

test('live prices wait for a click when the system asks for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Start prices' })).toBeVisible();
});

test('dark mode follows the system until it is chosen, and is remembered', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/examples/basic');
  const root = page.locator('html'), toggle = page.getByRole('button', { name: 'Dark mode' });
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('.sg-grid')).toHaveCSS('background-color', 'rgb(16, 32, 27)');
  await toggle.click();
  await expect(root).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'light');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
});

test('the glass effect is one slider, off at first, with backgrounds that open with it', async ({ page }) => {
  // Without a graphics card, as in CI, the landing page draws only a few frames per second with any look.
  test.slow();
  await page.goto('/');
  const root = page.locator('html'), open = page.getByRole('button', { name: 'Glass effect' }), slider = page.getByRole('slider', { name: 'Glass effect' });
  await expect(root).not.toHaveAttribute('data-look');
  await expect(page.locator('.backdrop canvas')).toHaveCount(0);
  await open.click();
  await expect(slider).toHaveValue('1');
  await expect(slider).toHaveAttribute('aria-valuetext', '1, off');
  await expect(page.getByRole('radio', { name: 'Ledger folds' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Green hills' })).toBeDisabled();
  await slider.press('ArrowRight');
  await expect(slider).toHaveValue('2');
  await expect(root).toHaveAttribute('data-look', 'glass');
  await slider.press('End');
  await expect(slider).toHaveValue('100');
  await page.getByRole('radio', { name: 'Green hills' }).check();
  const audit = await new AxeBuilder({ page }).include('#appearance').analyze();
  expect(audit.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) }))).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(slider).toBeHidden();
  await expect(open).toBeFocused();
  await page.reload();
  await expect(root).toHaveAttribute('data-look', 'glass');
  await open.click();
  await expect(slider).toHaveValue('100');
  await expect(page.getByRole('radio', { name: 'Green hills' })).toBeChecked();
  await slider.press('Home');
  await expect(root).not.toHaveAttribute('data-look');
  await expect(page.locator('.backdrop canvas')).toHaveCount(0);
});

test('panes stay glass after moving between pages, and choices flow', async ({ page }) => {
  // Without a graphics card, as in CI, the landing page draws only a few frames per second with any look.
  test.slow();
  await page.addInitScript(() => localStorage.setItem('tablio-glass', '100'));
  await page.goto('/docs');
  await page.getByRole('link', { name: 'React Tablio home' }).click();
  await expect(page.locator('.lead')).toBeVisible();
  // An opacity on a pane or around it would cut the glass off from the page behind it.
  await expect.poll(() => page.locator('.glass').evaluateAll(panes => panes.filter(pane => {
    for (let element: Element | null = pane; element; element = element.parentElement) if (getComputedStyle(element).opacity !== '1') return true;
    return false;
  }).length), { timeout: 20_000 }).toBe(0);
  await expect(page.locator('html')).toHaveAttribute('data-scene', 'lit').catch(() => expect(page.locator('html')).toHaveAttribute('data-glass', 'plain'));
  // The scene draws the glass, so a pane has no veil of its own. Without a graphics card it is almost solid, because a blur would be slow.
  const pane = await page.locator('.lead').evaluate(element => ({
    lit: document.documentElement.dataset.scene === 'lit', color: getComputedStyle(element).backgroundColor, veil: getComputedStyle(element, '::before').backgroundImage, frost: getComputedStyle(element, '::before').backdropFilter,
  }));
  expect(pane.frost).toBe('none');
  if (pane.lit) { expect(pane.color).toMatch(/[,/] 0\)$/); expect(pane.veil).toBe('none'); }
  const league = page.getByRole('group', { name: 'Order the league' }), goals = league.getByRole('button', { name: 'Most goals' });
  await goals.click();
  await expect(goals).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => Math.abs((await league.locator('.drop').boundingBox())!.x - (await goals.boundingBox())!.x)).toBeLessThan(1);
});

test('a slow example shows a table that is still loading', async ({ page }) => {
  await page.goto('/docs');
  await page.route('**/ChartsExample*', async route => { await new Promise(resolve => setTimeout(resolve, 1500)); await route.continue(); });
  await page.getByRole('link', { name: /^Charts/ }).click();
  const loading = page.getByRole('status').filter({ hasText: 'Loading example' });
  await expect(loading).toBeVisible();
  await expect(page.locator('.sg-grid').first()).toBeVisible();
  await expect(loading).toHaveCount(0);
});

test('panes are solid for readers who ask for less transparency', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('tablio-glass', '100'));
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }, { name: 'prefers-color-scheme', value: 'light' }] });
  await page.goto('/docs');
  // Wait for the scene where there is one: it must not take the color away again.
  await page.waitForFunction(() => document.documentElement.dataset.scene === 'lit', null, { timeout: 4000 }).catch(() => {});
  await expect(page.locator('.folder').first()).toHaveCSS('background-color', 'rgb(253, 255, 254)');
  expect(await page.locator('.folder').first().evaluate(pane => getComputedStyle(pane, '::before').backdropFilter)).toBe('none');
});

test('the topic menu previews, filters and opens a category menu', async ({ page }, testInfo) => {
  await page.goto('/docs');
  const tile = page.getByRole('link', { name: /^Column controls/ }), preview = tile.locator('.mini');
  await expect(preview).toHaveCSS('opacity', '0');
  await tile.hover();
  await expect(preview).toHaveCSS('opacity', '1');
  await expect(preview.locator('i').nth(1)).toHaveCSS('animation-name', 'right');
  await page.screenshot({ path: testInfo.outputPath('drawer-hover.png') });
  await page.getByRole('searchbox', { name: 'Filter topics' }).fill('excel');
  await expect(page.locator('.tile')).toHaveCount(1);
  await page.getByRole('searchbox', { name: 'Filter topics' }).fill('');
  await tile.click();
  const menu = page.getByRole('navigation', { name: 'Documentation navigation' });
  await expect(menu.getByRole('heading', { name: 'Find & organize' })).toBeVisible();
  // Only the pages of this category, not all of them.
  await expect(menu.locator('.nav-group a')).toHaveCount(7);
  await menu.getByRole('link', { name: 'All topics' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'What do you want to build?' })).toBeVisible();
});

test('every themed table renders and shows its code', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/showcase');
  const cards = page.locator('.themed');
  await expect(cards).toHaveCount(16);
  for (const card of await cards.all()) {
    await card.scrollIntoViewIfNeeded();
    await expect(card.locator('.sg-viewport .sg-row').first()).toBeVisible();
  }
  await cards.first().getByRole('button', { name: 'View code' }).click();
  await expect(cards.first().getByLabel('IncomeStatement.tsx source code')).toContainText("from '@tablio/react'");
  expect(errors).toEqual([]);
});

for (const [id, title] of routes) {
  test(`${title} mounts without runtime errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    // The headless example is an ordinary table, by design.
    const preview = page.locator(id === 'headless' ? '.headless-table' : '.sg-grid').first();
    await page.goto(`/examples/${id}`);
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
  await page.goto('/docs');
  await page.getByRole('button', { name: /Search documentation/ }).click();
  await page.getByRole('textbox', { name: 'Search pages' }).fill('no-match-page');
  await expect(page.getByText('No pages found.', { exact: false })).toBeVisible();
  await page.getByRole('textbox', { name: 'Search pages' }).fill('editing');
  await page.getByRole('dialog').getByRole('link', { name: /Inline editing/ }).click();
  await expect(page.getByRole('heading', { name: 'Inline editing', exact: true })).toBeVisible();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('What do you want to build?');
});

test('a third-party date picker works as a cell editor', async ({ page }) => {
  await page.goto('/examples/custom-editors');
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
  await page.goto('/examples/filtering');
  await page.getByRole('combobox', { name: 'Department', exact: true }).selectOption('Engineering');
  await page.getByLabel('Active only').check();
  await expect(page.getByText('6 rows', { exact: true })).toBeVisible();
  await page.getByLabel('Search employees').fill('Phoenix');
  await expect(page.getByText('1 rows', { exact: true })).toBeVisible();
  await page.goto('/examples/editing');
  await page.getByRole('gridcell', { name: '$68,000', exact: true }).dblclick();
  await page.getByRole('textbox', { name: 'Edit Salary' }).fill('-10');
  await page.getByRole('textbox', { name: 'Edit Salary' }).press('Enter');
  await expect(page.getByRole('alert')).toContainText('nonnegative');
  await page.getByRole('textbox', { name: 'Edit Salary' }).fill('92000');
  await page.getByRole('textbox', { name: 'Edit Salary' }).press('Enter');
  await expect(page.getByRole('gridcell', { name: '$92,000', exact: true })).toBeVisible();
  await page.goto('/examples/selection');
  await page.getByLabel('Select row 1', { exact: true }).check();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export selected to CSV' }).click();
  expect((await download).suggestedFilename()).toBe('react-tablio-employees.csv');
  await page.goto('/examples/virtualization');
  await page.getByRole('combobox', { name: 'Dataset size' }).selectOption('100000');
  await page.getByRole('button', { name: 'Last row' }).click();
  await expect(page.getByRole('gridcell', { name: '100000', exact: true })).toBeVisible();
  expect(await page.locator('.sg-row').count()).toBeLessThan(30);
});

test('mobile pages and their menu stay inside the screen', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ['/', '/docs', '/showcase', '/versions', '/examples/filtering']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeAttached();
    expect(await overflow(page), path).toBeLessThanOrEqual(0);
  }
  await page.getByRole('button', { name: 'Open navigation', exact: true }).click();
  await page.getByRole('navigation', { name: 'Documentation navigation' }).getByRole('link', { name: 'Filter builder' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Filter builder' })).toBeVisible();
  await page.getByRole('button', { name: 'Open navigation', exact: true }).click();
  await page.getByRole('navigation', { name: 'Site menu' }).getByRole('link', { name: 'Themed tables' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Tables dressed for the job' })).toBeVisible();
  await page.goto('/examples/filtering');
  await page.getByRole('button', { name: 'View code' }).click();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await page.screenshot({ path: testInfo.outputPath('source-mobile.png'), fullPage: true });
});

test('column groups, pinned rows, and asynchronous validation work', async ({ page }) => {
  await page.goto('/examples/layout');
  const revenue = page.getByRole('button', { name: 'Revenue' });
  await expect(page.getByRole('columnheader', { name: 'Q1' })).toHaveCount(0);
  await revenue.click();
  await expect(page.getByRole('columnheader', { name: 'Q1' })).toBeVisible();
  await page.getByLabel('Search regions').fill('Coastal');
  await expect(page.getByRole('gridcell', { name: 'North', exact: true })).toHaveCount(0);
  await expect(page.getByRole('gridcell', { name: 'All regions' })).toBeVisible();
  await page.goto('/examples/async-validation');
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
  await page.goto('/getting-started');
  await expect(page.getByRole('heading', { name: 'Start with a few rows.' })).toBeVisible();
  await page.goto('/api');
  await expect(page.getByRole('heading', { name: 'The building blocks.' })).toBeVisible();
  await page.goto('/features');
  await expect(page.getByRole('heading', { name: 'What React Tablio supports.' })).toBeVisible();
  await expect(page.locator('.coverage-table tbody tr')).toHaveCount(64);
  await page.goto('/does-not-exist');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

test('chart selection filters the grid and worker search resolves', async ({page}) => {
  await page.goto('/examples/charts');
  await page.getByRole('button', {name: /Design:/}).first().click();
  await expect(page.getByText('Showing Design')).toBeVisible();
  await expect(page.getByRole('grid', {name: 'Chart selection results'})).toBeVisible();
  await page.goto('/examples/worker');
  await page.getByRole('searchbox', {name: 'Search records'}).fill('Record 19999');
  await expect(page.getByRole('status')).toContainText('1 matching rows');
  await expect(page.getByRole('gridcell', {name: 'Record 19999'})).toBeVisible();
});

test('nested values, localized search and retry overlay work', async ({page}) => {
  await page.goto('/examples/extension');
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
  await page.goto('/examples/controls');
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

test('the basic grid fills its card, lines up its headers and opens a column menu', async ({ page }, testInfo) => {
  await page.goto('/examples/basic');
  const card = page.locator('.example-card'), header = card.getByRole('columnheader', { name: 'Role', exact: true });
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

test('the version page opens the same page in an older version and back', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/examples/columns');
  await page.getByRole('link', { name: /Choose another version/ }).click();
  await expect(page.getByText('You will open Column controls')).toBeVisible();
  await page.getByText('1 earlier release in 0.5').click();
  await page.screenshot({ path: testInfo.outputPath('versions.png') });
  await page.getByRole('link', { name: /^v0\.5\.0/ }).click();
  await expect(page).toHaveURL(/\/v\/0\.5\.0\/index\.html#\/examples\/columns$/);
  const bar = page.getByRole('complementary', { name: 'Documentation version' });
  await expect(bar).toContainText('v0.5.0');
  await expect(page.getByRole('grid', { name: 'Customizable columns' })).toBeVisible();
  // The old page runs the old package: its Columns control was still a disclosure.
  await expect(page.locator('summary', { hasText: /^Columns$/ })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('archive.png') });
  await page.getByRole('navigation', { name: 'Documentation navigation' }).getByRole('link', { name: 'Excel, print & PDF' }).click();
  await bar.getByRole('link', { name: /Go to the latest version/ }).click();
  await expect(page).toHaveURL(/4173\/examples\/excel-print$/);
  await page.goto('/v/0.2.0-beta.1/index.html#/examples/basic');
  await expect(page.getByRole('grid').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('the inventory example checks edits, updates totals and undoes', async ({ page }) => {
  await page.goto('/examples/inventory');
  const grid = page.locator('.sg-grid');
  await expect(grid.getByRole('row', { name: /Chennai \(8\)/ })).toContainText('318');
  await expect(page.getByText('7 products to reorder')).toBeVisible();
  const stock = grid.getByRole('row', { name: /SKU-1007/ }).getByRole('gridcell').nth(3);
  await stock.dblclick();
  await page.keyboard.press('Control+A'); await page.keyboard.type('-5'); await page.keyboard.press('Enter');
  await expect(grid.getByText('Use 0 or more')).toBeVisible();
  await page.keyboard.press('Control+A'); await page.keyboard.type('2'); await page.keyboard.press('Enter');
  await expect(stock).toHaveText('2');
  await expect(grid.getByRole('row', { name: /Chennai \(8\)/ })).toContainText('278');
  await expect(page.getByText('8 products to reorder')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(stock).toHaveText('42');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export to Excel' }).click();
  expect((await download).suggestedFilename()).toBe('inventory.xlsx');
});

test('an example has a JavaScript version and opens in an online editor', async ({ page, context }) => {
  let sent = '';
  await context.route('https://stackblitz.com/**', route => { sent = route.request().postData() ?? ''; return route.fulfill({ contentType: 'text/html', body: 'ok' }); });
  await page.goto('/examples/inventory');
  const popup = context.waitForEvent('page');
  await page.getByRole('button', { name: 'Edit online' }).click();
  await (await popup).waitForLoadState();
  const project = new URLSearchParams(sent);
  expect(project.get('project[files][src/InventoryExample.tsx]')).toContain("from '@tablio/react'");
  expect(JSON.parse(project.get('project[files][package.json]')!).dependencies).toHaveProperty('@tablio/react');
  await page.getByRole('button', { name: 'View code' }).click();
  await expect(page.locator('.code-block')).toContainText('type Item');
  await page.getByText('JavaScript', { exact: true }).click();
  await expect(page.locator('.code-block')).toContainText('useGridHistory');
  await expect(page.locator('.code-block')).not.toContainText('type Item');
});

test('release notes list every version and run the new examples', async ({ page }, testInfo) => {
  await page.goto('/releases');
  await expect(page.getByRole('heading', { level: 1, name: 'Release notes' })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('releases.png') });
  await page.getByRole('main').getByRole('link', { name: 'v0.9.0', exact: true }).click();
  await expect(page.locator('.release-example')).toHaveCount(1);
  await expect(page.locator('.release-example .sg-grid').last()).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('release.png'), fullPage: true });
});

test('a header dropped on the group bar groups the rows', async ({ page }, testInfo) => {
  await page.goto('/examples/basic');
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

const versions: string[] = JSON.parse(readFileSync('versions.json', 'utf8')).map((item: { version: string }) => item.version);
const urlOf = (version: string) => version === versions[0] ? '/index.html' : `/v/${version}/index.html`;
function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  return errors;
}
for (const from of versions) test(`version ${from} can reach every other version, on the same page`, async ({ page }) => {
  const errors = collectErrors(page);
  for (const to of versions.filter(version => version !== from)) {
    await page.goto(`${urlOf(from)}#/examples/editing`);
    await page.getByRole('link', { name: `v${from}. Choose another version` }).click();
    await page.getByRole('searchbox', { name: 'Find a version' }).fill(to);
    await page.getByRole('main').getByRole('link', { name: new RegExp(`^v${to.replaceAll('.', '\\.')}`) }).click();
    await expect(page.getByRole('link', { name: `v${to}. Choose another version` })).toBeVisible();
    const url = new URL(page.url());
    expect(to === versions[0] ? url.pathname : url.hash.slice(1)).toBe('/examples/editing');
    expect(page.url()).toContain(to === versions[0] ? '4173/' : `/v/${to}/`);
    await expect(page.getByRole('grid').first()).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('an old version remembers where the reader is', async ({ page }, testInfo) => {
  const errors = collectErrors(page);
  // Moving around inside an old version updates its link.
  await page.goto('/v/0.5.0/index.html#/examples/editing');
  await page.getByRole('navigation', { name: 'Documentation navigation' }).getByRole('link', { name: 'Selection & export' }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: testInfo.outputPath('old-version-mobile.png') });
  await page.getByRole('link', { name: /Choose another version/ }).click();
  await expect(page.getByText('You will open Selection & export')).toBeVisible();
  // The version the reader came from is not hidden inside a closed group.
  await expect(page.getByRole('link', { name: /^v0\.5\.0/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /^v0\.5\.0/ })).toHaveAttribute('aria-current', 'true');
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  // The old home page opens the topic menu.
  await page.goto('/v/0.5.0/index.html#/');
  await page.getByRole('link', { name: /Go to the latest version/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'What do you want to build?' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('code samples keep each line on one line', async ({ page }) => {
  // Highlighting adds class names such as `spread`, which site styles must not use.
  await page.goto('/theming');
  const heights = await page.locator('.code-block .token-line').evaluateAll(lines => lines.map(line => Math.round(line.getBoundingClientRect().height)));
  expect(Math.max(...heights)).toBeLessThan(40);
});

test('the colors example recolors the grid, and the guide shows every ready-made set', async ({ page }, testInfo) => {
  await page.goto('/examples/colors');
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
  await page.goto('/theming');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dark mode & colors');
  await expect(page.locator('.sg-grid')).toHaveCount(12);
  await expect(page.locator('.sg-grid .pg-group').first()).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('theming.png'), fullPage: true });
});

test('server trees and groups load what is opened', async ({ page }, testInfo) => {
  await page.goto('/examples/remote-tree');
  await expect(page.getByRole('row', { name: /North 1 Warehouse/ })).toBeVisible();
  await page.getByRole('row', { name: /North 1 Warehouse/ }).getByRole('button', { name: 'Expand row' }).click();
  await expect(page.getByRole('row', { name: /Shelf 1 Shelf/ })).toBeVisible();
  // A jump into the middle of 5,000 shelves loads that part only.
  await page.locator('.sg-viewport').evaluate(element => { element.scrollTop = 90000; });
  await expect(page.getByRole('row', { name: /Shelf 24\d\d Shelf/ }).first()).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('remote-tree.png') });
  await expect(page.getByRole('status').filter({ hasText: 'requests' })).toHaveText(/^[3-6] requests$/);

  await page.goto('/examples/remote-groups');
  await page.getByRole('button', { name: /Design \(/ }).click();
  await page.getByRole('button', { name: /Active \(/ }).click();
  await expect(page.getByText('Last request: Design › Active')).toBeVisible();
  await expect(page.getByText('employee.1@example.com')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('remote-groups.png') });
  await page.getByLabel('Group by').selectOption('Status only');
  await expect(page.getByRole('button', { name: /On leave \(/ })).toBeVisible();
});

test('a server pivot follows its dimensions', async ({ page }) => {
  await page.goto('/examples/remote-pivot');
  await expect(page.getByRole('columnheader', { name: 'On leave' })).toBeVisible();
  await page.getByLabel('Across').selectOption('department');
  await expect(page.getByRole('columnheader', { name: 'Engineering' })).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'On leave' })).toHaveCount(0);
});

test('live quotes change and recover from a lost connection', async ({ page }, testInfo) => {
  await page.goto('/examples/live-updates');
  const updates = () => page.locator('.sg-viewport [role=row] [aria-colindex="4"]').allTextContents().then(list => list.reduce((sum, text) => sum + (Number(text) || 0), 0));
  await expect.poll(updates).toBeGreaterThan(5);
  await page.getByRole('button', { name: 'Drop the connection' }).click();
  await expect(page.getByText('Connection lost, trying again…')).toBeVisible();
  const before = await updates();
  await expect(page.getByText('Live', { exact: true })).toBeVisible();
  await expect.poll(updates).toBeGreaterThan(before);
  await page.screenshot({ path: testInfo.outputPath('live-updates.png') });
});

test('a refused edit goes back and can be saved later', async ({ page }, testInfo) => {
  await page.goto('/examples/optimistic-editing');
  const cell = page.locator('.sg-viewport [role=row]').first().locator('[aria-colindex="2"]');
  await expect(cell).toHaveText('5.00');
  await page.getByLabel('Let saving fail').check();
  await cell.dblclick();
  await page.keyboard.press('Control+A'); await page.keyboard.type('42'); await page.keyboard.press('Enter');
  await expect(cell).toHaveText('42.00');
  await expect(cell).toHaveClass(/pg-cell-saving/);
  await expect(cell).toHaveText('5.00');
  await expect(cell).toHaveClass(/pg-cell-failed/);
  await page.screenshot({ path: testInfo.outputPath('optimistic.png') });
  await page.getByLabel('Let saving fail').uncheck();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(cell).toHaveText('42.00');
  await expect(page.getByText('Everything is saved')).toBeVisible();
});

test('order lines load when an order opens, and only once', async ({ page }, testInfo) => {
  await page.goto('/examples/remote-details');
  await page.getByRole('button', { name: 'Expand details 1', exact: true }).click();
  await expect(page.getByRole('grid', { name: 'Lines of order 1' })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('remote-details.png') });
  const viewport = page.locator('.sg-viewport').first();
  await viewport.evaluate(element => { element.scrollTop = 1500000; });
  await expect(page.getByRole('grid', { name: 'Lines of order 1' })).toHaveCount(0);
  await viewport.evaluate(element => { element.scrollTop = 0; });
  await expect(page.getByRole('grid', { name: 'Lines of order 1' })).toBeVisible();
  await expect(page.getByText('Requests for order lines: 1')).toBeVisible();
});

test('addresses from before 0.8 still open their page', async ({ page }) => {
  await page.goto('/#/examples/editing');
  await expect(page).toHaveURL(/4173\/examples\/editing$/);
  await expect(page.getByRole('grid').first()).toBeVisible();
  await page.goto('/index.html#/versions?from=0.5.0&page=%2Fapi');
  await expect(page).toHaveURL(/4173\/versions\?from=0\.5\.0/);
  await expect(page.getByText('You will open API reference')).toBeVisible();
  // Static hosts add a slash to folder addresses.
  await page.goto('/examples/editing/');
  await expect(page.getByRole('navigation', { name: 'Documentation navigation' })).toBeVisible();
  await expect(page).toHaveTitle(/React Tablio/);
});

test('the languages example changes text, numbers and direction', async ({ page }, testInfo) => {
  await page.goto('/examples/localization');
  const language = page.getByRole('combobox', { name: 'Language' }), grid = page.locator('.sg-grid').first();
  await expect(grid).toHaveCSS('direction', 'rtl');
  await expect(page.getByRole('columnheader', { name: 'السكان', exact: true })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('arabic.png') });
  await language.selectOption('de');
  await expect(grid).toHaveCSS('direction', 'ltr');
  await expect(page.getByText('12 Zeilen')).toBeVisible();
  await expect(page.getByRole('gridcell', { name: '3.287.263', exact: true })).toBeVisible();
  await page.getByRole('columnheader', { name: 'Bevölkerung', exact: true }).click({ button: 'right' });
  await expect(page.getByRole('menuitemcheckbox', { name: 'Aufsteigend sortieren' }).or(page.getByRole('menuitem', { name: 'Aufsteigend sortieren' }))).toBeVisible();
});

test('the keyboard example edits with Tab, and Tab can leave the grid', async ({ page }) => {
  await page.goto('/examples/keyboard');
  const cell = (name: string) => page.getByRole('gridcell', { name, exact: true }).first();
  const first = page.locator('.sg-viewport .sg-cell[aria-colindex="1"]').first();
  await expect(first).toContainText('Olivia Rhye');
  await first.click();
  await page.keyboard.press('Enter'); await page.keyboard.press('Control+A'); await page.keyboard.type('Olive'); await page.keyboard.press('Tab');
  await expect(first).toContainText('Olive');
  await expect(first).not.toContainText('Olivia');
  await expect(cell('Product Designer')).toBeFocused();
  await page.getByRole('checkbox', { name: 'Tab leaves the grid' }).check();
  await cell('Product Designer').click();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'After the grid' })).toBeFocused();
});

for (const theme of ['light', 'dark'] as const) test(`main documentation pages have no serious accessibility violations in ${theme}`, async ({ page }) => {
  test.slow();
  await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
  for (const path of ['/', '/docs', '/getting-started', '/accessibility', '/api', '/features', '/releases', '/components', '/comparison', '/migration', '/roadmap', '/community', '/examples/inventory', '/examples/localization', '/examples/keyboard']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    if (path.startsWith('/examples')) await expect(page.locator('.sg-grid').first()).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect.soft(violations.filter(item => ['serious', 'critical'].includes(item.impact ?? '')).map(item => `${path} ${item.id}: ${item.nodes.slice(0, 3).map(node => node.target).join(' | ')}`)).toEqual([]);
  }
});
