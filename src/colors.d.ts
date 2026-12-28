/** Any CSS color, including `var(--your-brand-color)`. Everything is optional. */
export interface GridColors {
  /** Focus rings, selection, switches, menus and drag markers. Also tints selected rows and the row under the pointer. */
  primary?: string;
  /** Grouped rows, group chips and the marker on unsaved cells. */
  secondary?: string;
  background?: string;
  /** Group, detail, pinned and filter rows, and the header unless `header` is set. Derived from `background`. */
  surface?: string;
  header?: string;
  text?: string;
  /** Set it with a strong `header` color. */
  headerText?: string;
  border?: string;
  selection?: string;
  /** Laid over the row under the pointer. Use a translucent color to keep cell formatting visible. */
  hover?: string;
  /** Validation messages. */
  danger?: string;
}
/** `dark` applies with `theme="dark"`, or with `theme="auto"` when the system is dark. `light` applies otherwise. */
export interface GridColorSchemes {
  light?: GridColors;
  dark?: GridColors;
}
