/** Theme token → CSS variable read by style.css. */
const variables = {
  background: '--pg-background', foreground: '--pg-foreground',
  headerBackground: '--pg-header', headerForeground: '--pg-header-foreground',
  border: '--pg-border', accent: '--pg-accent', selection: '--pg-selection', hover: '--pg-hover',
  fontFamily: '--pg-font-family', fontSize: '--pg-font-size', borderRadius: '--pg-radius', cellPadding: '--pg-cell-padding',
};
const lengths = new Set(['fontSize', 'borderRadius', 'cellPadding']);

/** CSS variables for the grid's `style` prop, or for any element around it. */
export function themeVariables(tokens) {
  const result = {};
  for (const [token, value] of Object.entries(tokens)) {
    if (token === 'colorScheme' || value === undefined || value === '') continue;
    if (!Object.prototype.hasOwnProperty.call(variables, token)) throw new Error(`Unknown theme token: ${token}`);
    const text = typeof value === 'number' && lengths.has(token) ? `${value}px` : String(value);
    // A theme may come from saved user input, so it must not be able to close the CSS rule.
    if (/[;{}<>\\]|\/\*/.test(text)) throw new Error(`Invalid value for theme token ${token}`);
    result[variables[token]] = text;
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
