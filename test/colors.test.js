import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import React from 'react';
import {renderToString} from 'react-dom/server';
import {colorStyle, colorVariables} from '../src/colors.js';
import {createThemeCss, palettes, themeVariables} from '../src/themes.js';
import {FilterBuilder} from '../src/filters.js';
const {DataGrid} = await import('../src/index.js');
const h = React.createElement;
const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
const columns = [{id: 'name', header: 'Name', width: 100}];
const grid = props => renderToString(h(DataGrid, {rows: [{id: 1, name: 'Ada'}], columns, getRowId: row => row.id, height: 200, ...props}));

test('one color is enough: shades are derived, and given colors win over derived ones', () => {
  assert.equal(colorStyle(undefined, 'light'), undefined);
  const primary = colorStyle({primary: '#0f766e', secondary: '', danger: undefined}, 'light');
  assert.equal(primary['--pg-accent'], '#0f766e');
  assert.match(primary['--pg-selection'], /var\(--pg-accent\) 14%/);
  assert.deepEqual(Object.keys(primary).sort(), ['--pg-accent', '--pg-hover', '--pg-selection']);
  const full = colorStyle({primary: 'red', background: '#000', selection: 'blue', surface: '#111', secondary: 'var(--brand)'}, 'dark');
  assert.equal(full['--pg-selection'], 'blue');
  assert.equal(full['--pg-header'], '#111');
  assert.equal(full['--pg-surface'], '#111');
  assert.match(full['--pg-border'], /--pg-foreground/);
  assert.match(full['--pg-group'], /--pg-secondary/);
  // A strong header does not spread to rows that use the normal text color.
  const header = colorStyle({header: '#123456', headerText: '#fff'}, 'light');
  assert.equal(header['--pg-header'], '#123456');
  assert.match(header['--pg-surface'], /--pg-background/);
  assert.equal(header['--pg-header-foreground'], '#fff');
  assert.equal(header['--pg-header-focus'], 'var(--pg-header-foreground)');
});

test('light and dark sets follow the theme, and auto leaves the choice to CSS', () => {
  const colors = {light: {primary: 'navy'}, dark: {primary: 'cyan', background: 'black'}};
  assert.equal(colorStyle(colors, 'light')['--pg-accent'], 'navy');
  assert.equal(colorStyle(colors, 'enterprise')['--pg-accent'], 'navy');
  assert.equal(colorStyle(colors, 'dark')['--pg-accent'], 'cyan');
  const auto = colorStyle(colors, 'auto');
  assert.equal(auto['--pg-accent'], 'var(--pg-light, navy) var(--pg-dark, cyan)');
  assert.equal(auto['--pg-background'], 'var(--pg-light, #fff) var(--pg-dark, black)');
  assert.deepEqual(colorStyle({dark: {primary: 'cyan'}}, 'light'), {});
});

test('wrong names and unsafe values are rejected', () => {
  assert.throws(() => colorStyle({primry: 'red'}, 'light'), /Unknown color: primry/);
  assert.throws(() => colorStyle({light: {}, primary: 'red'}, 'light'), /inside light or dark/);
  assert.throws(() => colorStyle({primary: 'red;} body{display:none'}, 'light'), /Invalid value for color primary/);
});

test('the grid and filter builder render the colors, and style still wins', () => {
  const html = grid({colors: {primary: '#0f766e', border: 'red'}, style: {'--pg-border': 'green'}});
  assert.match(html, /--pg-accent:#0f766e/);
  assert.match(html, /--pg-border:green/);
  assert.doesNotMatch(html, /--pg-border:red/);
  assert.doesNotMatch(grid({}), /--pg-/);
  assert.match(renderToString(h(FilterBuilder, {columns, colors: {primary: '#0f766e'}})), /--pg-accent:#0f766e/);
});

test('themes accept secondary, surface and danger', () => {
  assert.equal(themeVariables({surface: '#eee', danger: 'red'})['--pg-danger'], 'red');
  assert.match(createThemeCss('brand', {secondary: 'teal'}), /--pg-secondary: teal;\n {2}--pg-group: color-mix/);
});

test('the defaults used for auto match the stylesheet', () => {
  const variables = selector => Object.fromEntries([...css.slice(css.indexOf(`${selector} {`)).split('}')[0].matchAll(/(--pg-[\w-]+):\s*([^;]+);/g)].map(match => [match[1], match[2]]));
  const light = variables('.sg-grid'), dark = {...light, ...variables('.pg-theme-dark')};
  for (const [name, [variable, lightDefault, darkDefault]] of Object.entries(colorVariables)) {
    // These follow another color in the stylesheet.
    if (['secondary', 'surface', 'headerText'].includes(name)) continue;
    assert.equal(light[variable], lightDefault, name);
    assert.equal(dark[variable], darkDefault, name);
  }
});

const channels = hex => [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16));
const blend = (top, percent, base) => top.map((value, index) => value * percent / 100 + base[index] * (1 - percent / 100));
const luminance = color => color.map(value => value / 255).map(value => value <= .03928 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4)
  .reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0);
const contrast = (a, b) => {const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y); return (high + .05) / (low + .05);};
test('every ready-made palette is readable in light and dark', () => {
  for (const [name, schemes] of Object.entries(palettes)) for (const [mode, set] of Object.entries(schemes)) {
    const [primary, secondary, background, surface, text] = [set.primary, set.secondary, set.background, set.surface, set.text].map(channels);
    const selection = blend(primary, 14, background), group = blend(secondary, 12, background);
    for (const base of [background, surface, selection, group, blend(primary, 6, selection)]) assert.ok(contrast(text, base) >= 7, `${name} ${mode} text`);
    for (const base of [background, surface]) assert.ok(contrast(primary, base) >= 4.5, `${name} ${mode} primary ${contrast(primary, base)}`);
    assert.ok(contrast(secondary, group) >= 3, `${name} ${mode} secondary`);
  }
});
