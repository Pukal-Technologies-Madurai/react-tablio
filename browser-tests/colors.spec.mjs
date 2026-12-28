import {test, expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const open = async page => {
  await page.goto('/');
  await page.getByRole('combobox', {name: 'Example'}).selectOption('colors');
  await expect(page.locator('.sg-grid')).toBeVisible();
};
const background = (page, selector) => page.locator(selector).first().evaluate(element => getComputedStyle(element).backgroundColor);

test('every palette passes axe in light and dark, with the menus open', async ({page}) => {
  test.setTimeout(90_000);
  await open(page);
  for (const theme of ['light', 'dark']) for (const name of ['blue', 'emerald', 'violet', 'rose', 'amber', 'slate']) {
    await page.getByLabel('Grid theme').selectOption(theme);
    await page.getByLabel('Palette').selectOption(name);
    await page.getByRole('button', {name: 'Columns', exact: true}).click();
    // Colors are only final once the opening animation has finished.
    await page.waitForTimeout(250);
    const scan = await new AxeBuilder({page}).include('.sg-grid').include('.pg-filter-builder').analyze();
    expect(scan.violations.filter(violation => ['serious', 'critical'].includes(violation.impact)), `${name} ${theme}`).toEqual([]);
    await page.keyboard.press('Escape');
  }
});

test('auto follows the system and picks the matching color set', async ({page}, info) => {
  await open(page);
  await page.getByLabel('Grid theme').selectOption('auto');
  await page.emulateMedia({colorScheme: 'light'});
  await expect(page.locator('.sg-grid')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(page.locator('.sg-header')).toHaveCSS('background-color', 'rgb(241, 248, 245)');
  const selected = await background(page, '.sg-row[aria-selected=true]');
  await page.emulateMedia({colorScheme: 'dark'});
  await expect(page.locator('.sg-grid')).toHaveCSS('background-color', 'rgb(13, 27, 22)');
  await expect(page.locator('.sg-grid')).toHaveCSS('color', 'rgb(226, 242, 234)');
  await expect(page.locator('.pg-filter-group').first()).toHaveCSS('background-color', 'rgb(13, 27, 22)');
  expect(await background(page, '.sg-row[aria-selected=true]')).not.toBe(selected);
  await page.locator('main').screenshot({path: info.outputPath('colors-auto-dark.png')});
});
