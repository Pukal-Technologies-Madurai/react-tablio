const mix = (color, percent, base) => `color-mix(in srgb, ${color} ${percent}%, ${base})`;
/** Color → [CSS variable, light default, dark default]. The defaults repeat style.css; a test compares them. */
export const colorVariables = {
  primary: ['--pg-accent', '#265ad9', '#8cb9ff'],
  secondary: ['--pg-secondary', 'var(--pg-accent)', 'var(--pg-accent)'],
  background: ['--pg-background', '#fff', '#18212d'],
  surface: ['--pg-surface', '#f4f6f9', '#222f40'],
  header: ['--pg-header', '#f4f6f9', '#222f40'],
  text: ['--pg-foreground', '#17212f', '#edf2fa'],
  headerText: ['--pg-header-foreground', 'var(--pg-foreground)', 'var(--pg-foreground)'],
  border: ['--pg-border', '#d9dfe7', '#40516a'],
  selection: ['--pg-selection', '#e8f0ff', '#283f5b'],
  hover: ['--pg-hover', 'transparent', 'transparent'],
  danger: ['--pg-danger', '#b91c1c', '#fca5a5'],
};
export const groupTint = mix('var(--pg-secondary)', 12, 'var(--pg-background)');

/** Colors may come from saved user input, so a value must not be able to close a CSS rule. */
export function checkedValue(name, value) {
  const text = String(value);
  if (/[;{}<>\\]|\/\*/.test(text)) throw new Error(`Invalid value for ${name}`);
  return text;
}

function checkedColors(colors = {}) {
  const result = {};
  for (const [name, value] of Object.entries(colors)) {
    if (!Object.prototype.hasOwnProperty.call(colorVariables, name)) throw new Error(`Unknown color: ${name}`);
    if (value !== undefined && value !== null && value !== '') result[name] = checkedValue(`color ${name}`, value);
  }
  // The header is a surface unless it has its own color.
  if (result.surface && !result.header) result.header = result.surface;
  return result;
}

/** The `colors` prop as inline CSS variables. Shades that were not given are derived from those that were. */
export function colorStyle(colors, theme) {
  if (!colors) return undefined;
  let set;
  if ('light' in colors || 'dark' in colors) {
    for (const key of Object.keys(colors)) if (key !== 'light' && key !== 'dark') throw new Error(`Put the color ${key} inside light or dark`);
    const light = checkedColors(colors.light), dark = checkedColors(colors.dark);
    if (theme === 'auto') {
      // Only CSS knows the system setting before the page is interactive, so both values are sent and style.css picks one.
      set = {};
      for (const name of Object.keys({...light, ...dark})) {
        const [, lightDefault, darkDefault] = colorVariables[name];
        set[name] = `var(--pg-light, ${light[name] ?? lightDefault}) var(--pg-dark, ${dark[name] ?? darkDefault})`;
      }
    } else set = theme === 'dark' ? dark : light;
  } else set = checkedColors(colors);

  const style = {};
  if (set.primary) {
    style['--pg-selection'] = mix('var(--pg-accent)', 14, 'var(--pg-background)');
    style['--pg-hover'] = mix('var(--pg-accent)', 6, 'transparent');
  }
  const surface = mix('var(--pg-foreground)', 5, 'var(--pg-background)');
  if (set.background) {
    style['--pg-header'] = surface;
    style['--pg-border'] = mix('var(--pg-foreground)', 16, 'var(--pg-background)');
  }
  if (set.background || set.header) {
    // Group and pinned rows use the normal text color, so a strong header color must not reach them.
    style['--pg-surface'] = surface;
    style['--pg-header-foreground'] = 'var(--pg-foreground)';
  }
  if (set.secondary) style['--pg-group'] = groupTint;
  for (const [name, value] of Object.entries(set)) style[colorVariables[name][0]] = value;
  // A focus ring in the primary color could vanish on a header of the same color.
  if (set.headerText) style['--pg-header-focus'] = 'var(--pg-header-foreground)';
  return style;
}
