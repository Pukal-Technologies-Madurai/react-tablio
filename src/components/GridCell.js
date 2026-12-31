'use client';
import React from 'react';
import {valueOf} from '../core/columns.js';
import {cellContent, isInteractive} from '../grid/shared.js';
import {inBox} from '../selection.js';
import {InlineEditor} from './InlineEditor.js';
const h = React.createElement;

/** The value, an editor, or one of the grid's own controls, such as a group toggle. */
function contentOf({grid, entry, index, item, value, rowId, rowPinned, isEditing, toggle}) {
  const {editing, isExpanded, locale} = grid, {column} = item;
  if (entry.type === 'loading') return h('span', {className: 'pg-loading-cell'}, locale.loading);
  if (rowPinned && column.internal) return '';
  if (column.id === '__pg_drag') return entry.type === 'row' && h('button', {type: 'button', tabIndex: -1, className: 'pg-drag-handle',
    'aria-label': `${locale.moveRow} ${entry.id}`, 'aria-disabled': !grid.canMoveRows || undefined, title: grid.canMoveRows ? locale.moveRow : locale.moveRowSorted,
    onPointerDown: event => grid.startRowDrag(event, entry)}, h('span', {'aria-hidden': true}, '⠿'));
  if (column.id === '__pg_row_number') return (entry.dataIndex ?? index + grid.pageOffset) + 1;
  if (entry.type === 'group' && item.index === grid.firstDataIndex) return h('button', {
    type: 'button', tabIndex: -1, className: 'pg-group-toggle', style: {[grid.rtl ? 'paddingRight' : 'paddingLeft']: 8 + entry.depth * 16},
    'aria-expanded': isExpanded(entry), onClick: toggle,
  }, h('span', {className: 'pg-chevron', 'aria-hidden': true}, '▸'), ' ', String(entry.key ?? locale.emptyGroup), ` (${entry.rowCount})`);
  if (isEditing) return h(InlineEditor, {
    key: `${entry.id}:${column.id}`, row: entry.row, rowId, column, value, component: column.renderEditor ? undefined : grid.editors[column.editor], onError: grid.onEditError, locale,
    // Near the bottom edge the message would be clipped, so it opens upwards.
    messageAbove: grid.rowOffset(index) - grid.scroll.top > grid.bodyHeight / 2,
    onPendingChange: pending => {grid.validationPending.current = pending;},
    onCommit: (next, refocus) => {grid.onCellEdit({id: editing.id, row: entry.row, columnId: column.id, value: next}); grid.setEditing(null);
      // Tab saves and moves on, like in a spreadsheet.
      const step = {next: 1, previous: -1}[refocus];
      if (refocus && !(step && grid.stepCell(index, item.index, step))) grid.pendingFocus.current = true;},
    onCancel: () => {grid.setEditing(null); grid.pendingFocus.current = true;},
  });
  return cellContent(column, entry.type === 'group' ? undefined : entry.row, value, {rowId, ...(rowPinned && {rowPinned})});
}

/**
 * One cell. GridRow calls this as a function instead of mounting a component per cell: it holds no state,
 * and hundreds of extra components are measurable while scrolling.
 */
export function renderCell({grid, entry, index, item, height}) {
  const {editing, expandedDetails, isExpanded, locale, range, selectedIds} = grid, {column} = item;
  const rowPinned = entry.type === 'pinned' ? entry.section : undefined, pinnedInfo = rowPinned && {rowPinned};
  const rowId = entry.rowId ?? entry.id, hasData = entry.type === 'row' || !!rowPinned;
  const value = hasData ? valueOf(entry.row, column) : entry.aggregates?.[column.id];
  const isEditing = entry.type === 'row' && editing?.id === entry.id && editing?.columnId === column.id;
  const format = hasData && !column.internal ? grid.getCellFormat?.({row: entry.row, rowId, columnId: column.id, value, ...pinnedInfo}) : undefined;
  const position = {row: index, col: item.index};
  // Toggles leave focus on the cell, where arrow keys work.
  const toggle = () => {grid.toggleGroup(entry.id); grid.pendingFocus.current = position; grid.setFocus(position);};
  let content = contentOf({grid, entry, index, item, value, rowId, rowPinned, isEditing, toggle});
  if ((grid.treeParentId || entry.treeChildren !== undefined) && entry.type === 'row' && item.index === grid.firstDataIndex) {
    content = h('div', {className: 'pg-tree-cell', style: {[grid.rtl ? 'paddingRight' : 'paddingLeft']: entry.depth * 16}},
      entry.treeChildren ? h('button', {type: 'button', tabIndex: -1, className: 'pg-group-toggle pg-tree-toggle',
        'aria-label': isExpanded(entry) ? locale.collapseRow : locale.expandRow, 'aria-expanded': isExpanded(entry), onClick: toggle,
      }, h('span', {className: 'pg-chevron', 'aria-hidden': true}, '▸')) : h('span', {className: 'pg-tree-toggle'}),
      h('div', {className: 'pg-tree-content'}, content));
  }
  const first = item.index === 0 && entry.type === 'row', box = grid.selectedBox;
  return h('div', {
    key: column.id, role: 'gridcell', 'aria-colindex': item.index + 1,
    tabIndex: index === grid.tabRow && item.index === grid.tabCol ? 0 : -1,
    className: `sg-cell${grid.columnDrag?.id === column.id ? ' pg-column-dragging' : ''}${inBox(box, index, item.index) ? ' pg-cell-selected' : ''}${inBox(grid.fillPreview, index, item.index) ? ' pg-fill-preview' : ''}${format?.className ? ` ${format.className}` : ''}`,
    title: format?.title, 'aria-keyshortcuts': column.id === '__pg_drag' ? 'Alt+ArrowUp Alt+ArrowDown' : undefined,
    // Formatting cannot override the geometry, but its color replaces the pinned background.
    style: {...format?.style, ...grid.cellStyle(item, false, height),
      ...(format?.style?.backgroundColor && {backgroundColor: format.style.backgroundColor})},
    ref: element => {const key = `${index}:${item.index}`; if (element) grid.cellRefs.current.set(key, element); else grid.cellRefs.current.delete(key);},
    onFocus: () => grid.setFocus(position),
    onClick: event => {
      if (isInteractive(event)) return;
      grid.setFocus(position);
      if (hasData) grid.onCellClick?.({row: entry.row, rowId, columnId: column.id, value, event, ...pinnedInfo});
      if (rowPinned) grid.setRange(null);
      else if (grid.cellSelection) grid.selectRange({anchor: event.shiftKey && range ? range.anchor : position, focus: position});
    },
    onKeyDown: event => grid.cellKeyDown(event, index, item, entry),
    onDoubleClick: event => {if (!isInteractive(event)) grid.beginEdit(entry, column);},
    onContextMenu: event => {if (hasData) grid.onCellContextMenu?.({row: entry.row, rowId, columnId: column.id, value, event, ...pinnedInfo});},
  }, first && grid.selectionEnabled && h('input', {
    type: 'checkbox', className: 'pg-select', tabIndex: grid.tabNavigation === 'exit' ? -1 : undefined, checked: selectedIds.has(entry.id),
    disabled: !grid.isRowSelectable(entry.row), 'aria-label': `${locale.selectRow} ${entry.id}`,
    onChange: () => grid.selectRow(entry), onDoubleClick: event => event.stopPropagation(),
  }), first && grid.renderDetailPanel && h('button', {
    className: 'pg-detail-toggle', type: 'button', tabIndex: grid.tabNavigation === 'exit' ? -1 : undefined, 'aria-keyshortcuts': 'Alt+Enter', 'aria-expanded': expandedDetails.has(entry.id),
    'aria-label': `${expandedDetails.has(entry.id) ? locale.collapse : locale.expand} ${entry.id}`,
    onClick: () => grid.toggleDetails(entry.id),
  }, expandedDetails.has(entry.id) ? '−' : '+'), content,
  grid.canFill && box && !isEditing && index === box.bottom && item.index === box.right &&
    h('div', {className: 'pg-fill-handle', 'aria-hidden': true, onPointerDown: grid.startFill, onClick: event => event.stopPropagation(), onDoubleClick: event => event.stopPropagation()}));
}
