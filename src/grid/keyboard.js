import {valueOf} from '../core/columns.js';
import {rangeBox} from '../selection.js';
import {isInteractive} from './shared.js';

/** Keyboard behavior of headers and cells. */
export function createKeyboard(grid) {
  const {bodyHeight, count, detailLayout, entryAt, firstRow, isBodyRow, isExpandable, isExpanded, lastRow, layout, moveFocus, range, rowHeight, rowOffset, toggleGroup} = grid;
  // Column indexes grow in reading direction, so the arrow keys swap in RTL.
  const [backKey, forwardKey] = grid.rtl ? ['ArrowRight', 'ArrowLeft'] : ['ArrowLeft', 'ArrowRight'];
  /** Moves to the next or previous cell, across rows. False at either end of the grid. */
  const stepCell = (rowIndex, col, step) => {
    const size = layout.items.length, next = rowIndex * size + col + step, row = Math.floor(next / size);
    if (row < firstRow || row > lastRow) return false;
    moveFocus(row, next - row * size);
    return true;
  };
  const headerKeyDown = (event, item) => {
    if (grid.enableColumnMenu && !item.column.internal && event.altKey && event.key === 'ArrowDown') {
      event.preventDefault(); grid.openColumnMenu(item.column.id, event.currentTarget.closest('[role=columnheader]')); return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const step = {[backKey]: -1, [forwardKey]: 1}[event.key];
    if (step && event.shiftKey) {if (item.column.resizable !== false) grid.resizeBy(item, step * 10);}
    else if (step) grid.focusHeader(item.index + step);
    else if (event.key === 'Home') grid.focusHeader(0);
    else if (event.key === 'End') grid.focusHeader(layout.items.length - 1);
    else if (event.key === 'ArrowDown' && (count || grid.topCount || grid.bottomCount)) moveFocus(firstRow, item.index);
    else return;
    event.preventDefault();
  };
  const cellKeyDown = (event, rowIndex, item, entry) => {
    const key = event.key;
    if (entry.row !== undefined && !item.column.internal && !isInteractive(event)) {
      const cell = {row: entry.row, rowId: entry.rowId ?? entry.id, columnId: item.column.id, value: valueOf(entry.row, item.column), api: grid.api};
      for (const plugin of grid.plugins) {
        plugin.onCellKeyDown?.(event, cell);
        if (event.defaultPrevented) return;
      }
    }
    if (grid.canReorderRows && event.altKey && (key === 'ArrowUp' || key === 'ArrowDown') && entry.type === 'row'
      && (!isInteractive(event) || event.target.closest('.pg-drag-handle'))) {
      event.preventDefault();
      const step = key === 'ArrowUp' ? -1 : 1;
      let index = rowIndex + step;
      if (entryAt(index)?.type === 'detail') index += step;
      if (isBodyRow(index) && grid.reorderRow({id: entry.id, index, position: step < 0 ? 'before' : 'after'})) moveFocus(index, item.index);
      return;
    }
    if (isInteractive(event)) return;
    if (grid.canFill && range && (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && ['d', 'r'].includes(key.toLowerCase())) {
      const box = rangeBox(range), down = key.toLowerCase() === 'd';
      if (down ? box.bottom > box.top : box.right > box.left) {
        event.preventDefault();
        if (down) grid.fillCells({...box, bottom: box.top}, {...box, top: box.top + 1, axis: 'row', backwards: false});
        else grid.fillCells({...box, right: box.left}, {...box, left: box.left + 1, axis: 'col', backwards: false});
        return;
      }
    }
    if ((event.ctrlKey || event.metaKey) && key.toLowerCase() === 'c') {
      event.preventDefault(); grid.copySelection().catch(grid.onEditError ?? (() => {})); return;
    }
    if ((event.ctrlKey || event.metaKey) && key.toLowerCase() === 'a' && grid.selectionEnabled && grid.selectionMode === 'multiple' && grid.virtualRowCount === undefined) {
      event.preventDefault();
      if (!grid.selection.allSelected) grid.selection.toggleAll();
      return;
    }
    if (key === 'Enter' && event.altKey && grid.renderDetailPanel) {
      event.preventDefault();
      if (entry.type === 'row') grid.toggleDetails(entry.id);
      return;
    }
    if (key === 'Enter' || key === 'F2') {event.preventDefault(); grid.beginEdit(entry, item.column); return;}
    if (key === ' ' && grid.selectionEnabled) {event.preventDefault(); grid.selectRow(entry); return;}
    if (key === 'Tab' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      if (grid.tabNavigation !== 'exit' && stepCell(rowIndex, item.index, event.shiftKey ? -1 : 1)) event.preventDefault();
      return;
    }
    if (grid.hierarchical && item.index === grid.firstDataIndex && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey) {
      if (key === forwardKey && isExpandable(entry) && !isExpanded(entry)) {event.preventDefault(); toggleGroup(entry.id); return;}
      if (key === backKey && isExpandable(entry) && isExpanded(entry)) {event.preventDefault(); toggleGroup(entry.id); return;}
      if (key === backKey && entry.depth > 0) {
        let parent = rowIndex - 1;
        while (parent >= 0 && (entryAt(parent).type === 'detail' || entryAt(parent).depth >= entry.depth)) parent--;
        if (parent >= 0) {event.preventDefault(); moveFocus(parent, item.index); return;}
      }
    }
    if (key === 'ArrowUp' && rowIndex === firstRow && !event.shiftKey) {event.preventDefault(); grid.focusHeader(item.index); return;}
    const pageRows = Math.max(1, Math.floor(bodyHeight / rowHeight));
    const commands = {
      ArrowDown: [rowIndex + 1, item.index], ArrowUp: [rowIndex - 1, item.index],
      [backKey]: [rowIndex, item.index - 1], [forwardKey]: [rowIndex, item.index + 1],
      // Stop at the body edge before stepping into a pinned section.
      PageDown: [rowIndex < count - 1 ? Math.min(count - 1, Math.max(rowIndex + 1, detailLayout && isBodyRow(rowIndex)
        ? detailLayout.indexAt(rowOffset(rowIndex) + bodyHeight) - 1 : rowIndex + pageRows)) : rowIndex + 1, item.index],
      PageUp: [rowIndex > 0 ? Math.max(0, Math.min(rowIndex - 1, detailLayout && isBodyRow(rowIndex)
        ? detailLayout.indexAt(Math.max(0, rowOffset(rowIndex) - bodyHeight)) + 1 : rowIndex - pageRows)) : rowIndex - 1, item.index],
      Home: [event.ctrlKey || event.metaKey ? 0 : rowIndex, 0],
      End: [event.ctrlKey || event.metaKey ? count - 1 : rowIndex, layout.items.length - 1],
    };
    if (commands[key]) {
      const destination = commands[key];
      if (entryAt(destination[0])?.type === 'detail') destination[0] += key === 'ArrowUp' || key === 'PageUp' ? -1 : 1;
      event.preventDefault(); moveFocus(...destination, event.shiftKey);
    }
  };
  return {headerKeyDown, cellKeyDown, stepCell};
}
