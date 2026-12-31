'use client';
import React from 'react';
import {renderRow} from './GridRow.js';
const h = React.createElement;

/** Rows fixed above or below the scrolled area. */
export function renderPinnedRows({grid, section}) {
  const top = section === 'top', rows = top ? grid.pinnedTopRows : grid.pinnedBottomRows;
  if (!rows.length) return null;
  const firstIndex = top ? grid.firstRow : grid.count;
  const firstAriaIndex = grid.headerRowCount + 1 + (top ? 0 : grid.topCount + grid.dataRowTotal);
  return h('div', {role: 'rowgroup', className: `pg-pinned-rows pg-pinned-${section}`, style: {height: grid.pinnedHeight(rows.length)}},
    h('div', {role: 'presentation', style: {position: 'relative', width: grid.layout.width, transform: `translateX(${grid.rtl ? grid.scroll.left : -grid.scroll.left}px)`}},
      rows.map((row, offset) => {
        const entry = grid.pinnedEntry(section, row);
        return renderRow({key: entry.id, grid, entry, index: firstIndex + offset, top: offset * grid.rowHeight, ariaRowIndex: firstAriaIndex + offset});
      })));
}

/** The scrolled area. Only rows and columns near the viewport are mounted. */
export function renderBody({grid}) {
  return h('div', {ref: grid.viewport, className: 'sg-viewport', onScroll: grid.syncScroll,
    style: {height: grid.bodyHeight, overflow: 'auto', position: 'relative'}},
  h('div', {role: 'rowgroup', style: {height: grid.physicalHeight, width: Math.max(grid.layout.width, 1), position: 'relative'}},
    grid.bodyRows.map(row => renderRow({...row, grid}))));
}
