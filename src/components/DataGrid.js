'use client';
import React from 'react';
import {colorStyle} from '../colors.js';
import {valueOf} from '../core/columns.js';
import {ColumnMenu, Icon} from '../column-ui.js';
import {columnMenuItems} from '../grid/menu-items.js';
import {EMPTY} from '../grid/shared.js';
import {useGrid} from '../grid/useGrid.js';
import {renderBody, renderPinnedRows} from './GridBody.js';
import {renderHeaderRows} from './GridHeader.js';
import {renderColumnsPanel, renderToolbarRow, renderGroupBar} from './GridToolbar.js';
import {renderPagination} from './Pagination.js';
const h = React.createElement;

function renderPluginFooters({grid}) {
  const {entryAt, selectedBox: box} = grid;
  /** Raw values of the selected cells, so a footer can summarize them. */
  const getRangeValues = () => {
    const values = [];
    if (box) for (let row = box.top; row <= box.bottom; row++) {
      const entry = entryAt(row);
      if (entry?.type === 'row') for (const {column} of grid.layout.items.slice(box.left, box.right + 1)) if (!column.internal) values.push(valueOf(entry.row, column));
    }
    return values;
  };
  return grid.footers.map(plugin => h('div', {key: plugin.name, className: 'pg-plugin-footer', style: {height: plugin.footerHeight ?? 36}},
    plugin.renderFooter({api: grid.api, rowCount: grid.sourceCount, selectedIds: grid.selectedIds, range: grid.range, getRangeValues})));
}

/** Shown over the body while there is nothing else to show there. */
function renderStatusOverlay({grid}) {
  const {error, loading, locale, onRetry} = grid;
  if (error) return h('div', {role: 'alert', className: 'pg-overlay'}, grid.renderError ? grid.renderError({error, retry: onRetry})
    : h(React.Fragment, null, String(error.message ?? error), onRetry && h('button', {type: 'button', onClick: onRetry}, locale.retry)));
  if (grid.count) return null;
  return h('div', {role: 'status', className: 'pg-overlay'}, loading ? grid.renderLoading?.() ?? locale.loading : grid.renderNoRows?.() ?? locale.noRows);
}

/** Application data and commits remain controlled by the caller. */
export function DataGrid(props) {
  const grid = useGrid(props);
  const {ariaLabel = grid.locale.grid, className = '', colors, loading = false, style, theme = 'light'} = props;
  const {columnDrag, columnMenu, locale} = grid;
  return h('div', {
    ref: grid.gridRef, className: `sg-grid pg-theme-${theme}${grid.fullscreen ? ' pg-fullscreen' : ''}${columnDrag ? ' pg-dragging-column' : ''}${grid.rtl ? ' pg-rtl' : ''} ${className}`, dir: grid.direction,
    style: {...colorStyle(colors, theme), ...style, height: grid.effectiveHeight}, onPaste: grid.pasteCells,
  },
  renderToolbarRow({grid}),
  renderGroupBar({grid}),
  h('div', {className: 'pg-grid-body', role: grid.hierarchical ? 'treegrid' : 'grid', 'aria-label': ariaLabel,
    'aria-rowcount': grid.dataRowTotal + grid.headerRowCount + grid.topCount + grid.bottomCount, 'aria-colcount': grid.displayColumns.length,
    'aria-busy': loading || grid.pasting, 'aria-multiselectable': grid.selectionEnabled ? grid.selectionMode === 'multiple' : undefined},
  renderHeaderRows({grid}),
  renderPinnedRows({grid, section: 'top'}),
  renderBody({grid}),
  renderPinnedRows({grid, section: 'bottom'})),
  renderPluginFooters({grid}),
  renderPagination({grid}),
  h(ColumnMenu, {open: columnMenu.open, anchor: columnMenu.anchor, token: columnMenu.token, onClose: grid.closeColumnMenu, backLabel: locale.back, rtl: grid.rtl,
    label: `${locale.columnMenu}: ${grid.nameOf(columnMenu.id)}`, items: columnMenu.open ? columnMenuItems(grid) : EMPTY}),
  renderColumnsPanel({grid}),
  columnDrag && h('div', {ref: grid.ghostRef, popover: 'manual', 'aria-hidden': true, className: `pg-drag-ghost${columnDrag.group ? ' pg-ghost-group' : ''}`}, h(Icon, {name: columnDrag.group ? 'group' : 'grip'}), grid.nameOf(columnDrag.id)),
  h('span', {'aria-live': 'polite', className: 'pg-visually-hidden'}, grid.announcement),
  renderStatusOverlay({grid}));
}
