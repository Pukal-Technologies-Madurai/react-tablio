export const EMPTY = Object.freeze([]);
export const EMPTY_SET = new Set();
export const EMPTY_OBJECT = Object.freeze({});
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const canEdit = (column, row) => typeof column.editable === 'function' ? column.editable(row) : !!column.editable;
/** True for events from a control inside a cell, which keeps its own keyboard and pointer behavior. */
export const isInteractive = event => event.target !== event.currentTarget &&
  event.target.closest?.('input,select,textarea,button,a,[contenteditable="true"],[role="button"]');
/** What a cell shows when nothing else, such as an editor, takes its place. */
export const cellContent = (column, row, value, params) => row !== undefined && column.render
  ? column.render({row, value, ...params})
  : column.format ? column.format(value, row) : String(value ?? '');
