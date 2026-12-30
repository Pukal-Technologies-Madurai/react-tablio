import type { GridColors } from '@tablio/react';
import { useTheme } from '../theme';

/** The landing page's grids read the site's own variables, the way a product would theme them. */
const colors: GridColors = {
  primary: 'var(--accent)', secondary: 'var(--accent)', background: 'var(--sheet)', text: 'var(--ink)', surface: 'var(--sheet-2)', border: 'var(--border)', danger: 'var(--danger)', headerText: 'var(--muted)',
};
const style = { '--pg-font-family': 'inherit', '--pg-font-size': '15px', '--pg-radius': '14px', '--pg-cell-padding': '14px' } as React.CSSProperties;
export const useGridLook = () => ({ theme: useTheme(), colors, style });
