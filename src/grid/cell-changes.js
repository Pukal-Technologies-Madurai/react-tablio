import {valueOf} from '../core/columns.js';
import {validateChangesAsync} from '../core/validate-changes.js';
import {parseEditorValue} from '../values.js';
import {fillArea, fillSeries, rangeBox} from '../selection.js';
import {canEdit, isInteractive} from './shared.js';

/** Copy, paste and fill. The factories in this folder run on every render with that render's `grid`. */
export function createCellChanges(grid) {
  const {count, displayColumns, entryAt, focus, isBodyRow, layout, onEditError, onPasteCells, pasteRequest, range, setPasting} = grid;
  const copySelection = async () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return false;
    const box = rangeBox(range ?? {anchor: focus, focus}), lines = [];
    for (let rowIndex = box.top; rowIndex <= box.bottom; rowIndex++) {
      const entry = entryAt(rowIndex);
      if (entry?.type !== 'row' && entry?.type !== 'pinned') continue;
      lines.push(layout.items.slice(box.left, box.right + 1)
        .map(({column}) => String(valueOf(entry.row, column) ?? '').replace(/[\t\r\n]/g, ' ')).join('\t'));
    }
    await navigator.clipboard.writeText(lines.join('\n'));
    return true;
  };
  /** Checks every {entry, column, read} target, then proposes them together. An error commits nothing. */
  const proposeChanges = targets => {
    pasteRequest.current?.abort();
    try {
      const changes = [], checks = [];
      for (const {entry, column, read} of targets) {
        if (entry?.type !== 'row' || !canEdit(column, entry.row)) continue;
        const value = read(entry.row);
        const message = column.validate?.(value, entry.row);
        if (message) throw new Error(message);
        changes.push({id: entry.id, row: entry.row, columnId: column.id, value});
        if (column.validateAsync) checks.push(signal => column.validateAsync(value, entry.row, {signal}));
      }
      // Commit the validated batch once; an error never partially commits it.
      if (!checks.length) {onPasteCells(changes); return;}
      const controller = new AbortController();
      pasteRequest.current = controller; setPasting(true);
      validateChangesAsync(checks, controller.signal).then(() => {
        if (!controller.signal.aborted) onPasteCells(changes);
      }).catch(cause => {if (!controller.signal.aborted) onEditError?.(cause);}).finally(() => {
        if (pasteRequest.current !== controller) return;
        controller.abort(); pasteRequest.current = null; setPasting(false);
      });
    } catch (cause) {onEditError?.(cause);}
  };
  const pasteCells = event => {
    if (!onPasteCells || isInteractive(event)) return;
    const text = event.clipboardData?.getData('text/plain');
    if (text == null) return;
    event.preventDefault();
    if (!isBodyRow(focus.row)) return;
    try {
      if (text.length > 10_000_000) throw new RangeError('Paste text exceeds 10 MB');
      const lines = text.replaceAll('\r\n', '\n').replace(/\n$/, '').split('\n');
      if (lines.length > 10000) throw new RangeError('Paste supports at most 10000 rows per operation');
      const targets = [];
      for (let r = 0; r < lines.length && focus.row + r < count; r++) {
        const entry = entryAt(focus.row + r);
        lines[r].split('\t').forEach((value, c) => {
          const column = displayColumns[focus.col + c];
          if (column) targets.push({entry, column, read: row => parseEditorValue(column, value, row)});
        });
      }
      proposeChanges(targets);
    } catch (cause) {onEditError?.(cause);}
  };
  const canFill = grid.enableFillHandle && grid.cellSelection && !!onPasteCells;
  const fillCells = (source, area) => {
    if (!area) return;
    const span = (from, to) => Array.from({length: to - from + 1}, (_, index) => from + index);
    if (area.bottom - area.top >= 10000) {onEditError?.(new RangeError('Fill supports at most 10000 rows per operation')); return;}
    const rowsBetween = (top, bottom) => span(top, bottom).map(entryAt).filter(entry => entry?.type === 'row');
    const columnsBetween = (left, right) => displayColumns.slice(left, right + 1).filter(column => !column.internal);
    const nearestFirst = list => area.backwards ? list.reverse() : list;
    const targets = [];
    if (area.axis === 'row') {
      const from = rowsBetween(source.top, source.bottom), to = nearestFirst(rowsBetween(area.top, area.bottom));
      if (from.length) for (const column of columnsBetween(source.left, source.right)) {
        const values = fillSeries(from.map(entry => valueOf(entry.row, column)), to.length, area.backwards);
        to.forEach((entry, index) => targets.push({entry, column, read: () => values[index]}));
      }
    } else {
      const from = columnsBetween(source.left, source.right), to = nearestFirst(columnsBetween(area.left, area.right));
      if (from.length) for (const entry of rowsBetween(source.top, source.bottom)) {
        const values = fillSeries(from.map(column => valueOf(entry.row, column)), to.length, area.backwards);
        // Another column may store another type, so the value is read as if it had been pasted.
        to.forEach((column, index) => targets.push({entry, column, read: row => parseEditorValue(column, String(values[index] ?? ''), row)}));
      }
    }
    if (targets.length) proposeChanges(targets);
  };
  const fillTarget = cell => range && canFill ? fillArea(rangeBox(range), cell) : null;
  return {copySelection, pasteCells, canFill, fillCells, fillTarget};
}
