'use client';
import React from 'react';
import {isInteractive} from '../grid/shared.js';
import {renderCell} from './GridCell.js';
const h = React.createElement;

function renderDetailRow({grid, key, entry, top, ariaRowIndex}) {
  const {scroll} = grid;
  return h('div', {key, role: 'row', className: 'pg-detail-row', 'aria-rowindex': ariaRowIndex,
    style: {position: 'absolute', top, height: grid.detailRowHeight, width: Math.max(grid.layout.width, scroll.width)}},
  h('div', {role: 'gridcell', 'aria-colspan': grid.displayColumns.length, style: {position: 'sticky', [grid.rtl ? 'right' : 'left']: 0, width: scroll.width || '100%', height: '100%', overflow: 'auto'}},
    h('div', {role: 'region', 'aria-label': `${grid.locale.expand}: ${entry.id}`}, grid.renderDetailPanel({row: entry.row, rowId: entry.id}))));
}

/**
 * A data, group, loading, pinned or detail row at `top` pixels. The parts of the grid are functions, not components: React's
 * development build compares the props of every component, and `grid` holds all rows.
 */
export function renderRow({grid, key, entry, index, top, ariaRowIndex}) {
  if (entry.type === 'detail') return renderDetailRow({grid, key, entry, top, ariaRowIndex});
  const {editing, rowDrop, selectedIds} = grid, isRow = entry.type === 'row';
  const rowPinned = entry.type === 'pinned' ? entry.section : undefined, height = rowPinned ? grid.rowHeight : grid.rowSize(index);
  return h('div', {
    key, role: 'row', 'aria-rowindex': ariaRowIndex,
    'aria-selected': isRow && (grid.selectionEnabled || selectedIds.size) ? selectedIds.has(entry.id) : undefined,
    'aria-level': !rowPinned && grid.hierarchical ? entry.depth + 1 : undefined,
    'aria-expanded': grid.isExpandable(entry) ? grid.isExpanded(entry) : undefined,
    className: `sg-row${isRow && editing?.id === entry.id ? ' pg-editing' : ''}${entry.type === 'group' ? ' pg-group' : ''}${rowPinned ? ' pg-pinned-row' : ''}${rowDrop?.id === entry.id && isRow ? ' pg-row-dragging' : ''}${rowDrop?.index === index ? ` pg-row-drop-${rowDrop.position}` : ''}`,
    'data-pg-row': index,
    onClick: event => {if ((isRow || rowPinned) && !isInteractive(event)) grid.onRowClick?.({row: entry.row, rowId: entry.rowId ?? entry.id, event, ...(rowPinned && {rowPinned})});},
    style: {position: 'absolute', top, width: Math.max(grid.layout.width, grid.scroll.width), height},
  }, grid.visible.map(item => renderCell({grid, entry, index, item, height})));
}
