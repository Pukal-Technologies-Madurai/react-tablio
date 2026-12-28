import {checkedValue, groupTint} from './colors.js';

/** Theme token → CSS variable read by style.css. */
const variables = {
  background: '--pg-background', foreground: '--pg-foreground',
  headerBackground: '--pg-header', headerForeground: '--pg-header-foreground',
  surface: '--pg-surface', border: '--pg-border', accent: '--pg-accent', secondary: '--pg-secondary', danger: '--pg-danger',
  selection: '--pg-selection', hover: '--pg-hover',
  fontFamily: '--pg-font-family', fontSize: '--pg-font-size', borderRadius: '--pg-radius', cellPadding: '--pg-cell-padding',
};
const lengths = new Set(['fontSize', 'borderRadius', 'cellPadding']);

/** CSS variables for the grid's `style` prop, or for any element around it. */
export function themeVariables(tokens) {
  const result = {};
  for (const [token, value] of Object.entries(tokens)) {
    if (token === 'colorScheme' || value === undefined || value === '') continue;
    if (!Object.prototype.hasOwnProperty.call(variables, token)) throw new Error(`Unknown theme token: ${token}`);
    result[variables[token]] = checkedValue(`theme token ${token}`, typeof value === 'number' && lengths.has(token) ? `${value}px` : value);
    if (token === 'secondary') result['--pg-group'] = groupTint;
  }
  return result;
}

/** A stylesheet for `<DataGrid theme="name">`. */
export function createThemeCss(name, tokens) {
  if (!/^[a-z][a-z0-9-]*$/.test(name)) throw new Error('Theme names use lowercase letters, digits and hyphens');
  if (tokens.colorScheme !== undefined && !['light', 'dark'].includes(tokens.colorScheme)) throw new Error('colorScheme must be light or dark');
  const lines = Object.entries(themeVariables(tokens)).map(([variable, value]) => `  ${variable}: ${value};`);
  if (tokens.colorScheme) lines.push(`  color-scheme: ${tokens.colorScheme};`);
  // Two classes, so the theme wins over style.css whatever the import order.
  return `.sg-grid.pg-theme-${name} {\n${lines.join('\n')}\n}\n`;
}

const scheme = (primary, secondary, background, surface, text, border) => Object.freeze({primary, secondary, background, surface, text, border});
/** Ready-made light and dark sets for the `colors` prop. */
export const palettes = Object.freeze({
  blue: {light: scheme('#1d4ed8', '#0e7490', '#ffffff', '#f3f6fc', '#172033', '#d6deeb'), dark: scheme('#7fb0ff', '#5fd0e6', '#0f1726', '#1a2438', '#e6ecf7', '#33415c')},
  emerald: {light: scheme('#047857', '#4d7c0f', '#ffffff', '#f1f8f5', '#14281f', '#d2e2da'), dark: scheme('#4fd6a4', '#b4d95f', '#0d1b16', '#162a22', '#e2f2ea', '#2d4a3d')},
  violet: {light: scheme('#6d28d9', '#be185d', '#ffffff', '#f7f4fd', '#241a38', '#e0d8ef'), dark: scheme('#b79bff', '#f58bbd', '#161224', '#231c37', '#ece7f8', '#41365f')},
  rose: {light: scheme('#be123c', '#7e22ce', '#ffffff', '#fdf4f5', '#331820', '#efd8dd'), dark: scheme('#ff8fa6', '#cf9bff', '#1f1115', '#301b21', '#f9e8ec', '#573440')},
  amber: {light: scheme('#a34a07', '#0f766e', '#fffdf9', '#faf4e9', '#2c2113', '#e8dcc6'), dark: scheme('#f7b955', '#58cfc0', '#1b160d', '#2a2315', '#f6eedd', '#4d4128')},
  slate: {light: scheme('#334155', '#0369a1', '#ffffff', '#f4f6f8', '#0f172a', '#d8dee6'), dark: scheme('#cbd5e1', '#7cc8f5', '#121417', '#1d2126', '#eceff3', '#3a414b')},
});
