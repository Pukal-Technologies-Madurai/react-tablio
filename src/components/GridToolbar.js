'use client';
import React from 'react';
import {ColumnPanel, Icon} from '../column-ui.js';
import {EMPTY} from '../grid/shared.js';
const h = React.createElement;

/** A locale may give a whole sentence; otherwise the number stands before one word. */
const countText = ({locale, fillTemplate, formatNumber}, template, word, count) => locale[template] ? fillTemplate(locale[template], {count}) : `${formatNumber(count)} ${locale[word]}`;

export function renderToolbarRow({grid}) {
  if (!grid.hasToolbar) return null;
  const {columnPanel, density, fullscreen, locale, selectedIds, sourceCount} = grid;
  return h('div', {ref: grid.toolbarRef, className: 'pg-toolbar'},
    h('span', {'aria-live': 'polite'}, countText(grid, 'rowCount', 'rows', grid.groupBy.length && !grid.treeParentId ? grid.model.length : sourceCount)),
    grid.selectionEnabled && h('span', {'aria-live': 'polite'}, countText(grid, 'selectedCount', 'selected', selectedIds.size)),
    grid.showQuickFilter && h('input', {type: 'search', 'aria-label': locale.search, placeholder: locale.search, value: grid.query,
      onChange: event => grid.updateQuery(event.target.value)}),
    grid.showDensitySelector && h('select', {'aria-label': locale.density, value: density, onChange: event => grid.setDensity(event.target.value)},
      ['compact', 'comfortable', 'spacious'].map(value => h('option', {key: value, value}, locale[value]))),
    grid.renderToolbar?.({selectedIds, rowCount: sourceCount, clearFilters: () => {grid.updateQuery(''); grid.updateFilters({});}}),
    grid.plugins.map(plugin => plugin.renderToolbar && h(React.Fragment, {key: plugin.name}, plugin.renderToolbar({selectedIds, rowCount: sourceCount, api: grid.api}))),
    grid.enableFullscreen && h('button', {type: 'button', className: 'pg-fullscreen-toggle', 'aria-pressed': fullscreen,
      onClick: () => {grid.setFullscreenHeight(window.innerHeight); grid.setFullscreen(value => !value);}}, fullscreen ? locale.exitFullscreen : locale.fullscreen),
    grid.showToolbar && h('div', {className: 'pg-column-menu'}, h('button', {ref: grid.columnsButton, type: 'button', className: 'pg-columns-button', 'aria-haspopup': 'dialog', 'aria-expanded': columnPanel,
      onClick: () => grid.setColumnPanel(open => !open)}, h(Icon, {name: 'columns'}), locale.columns)));
}

/** Drop a header here to group by it. */
export function renderGroupBar({grid}) {
  if (!grid.canGroup) return null;
  const {columnDrag, groupBy, locale, nameOf} = grid;
  return h('div', {ref: grid.groupBarRef, role: 'group', 'aria-label': locale.groupBy, className: `pg-group-bar${columnDrag ? ' pg-group-bar-ready' : ''}${columnDrag?.group ? ' pg-drop-target' : ''}`, style: {height: grid.groupBarHeight}},
    h(Icon, {name: 'group'}), groupBy.map(id => h('span', {key: id, className: 'pg-chip'}, nameOf(id),
      h('button', {type: 'button', 'aria-label': `${locale.ungroup} ${nameOf(id)}`, title: locale.ungroup, onClick: () => grid.toggleGroupBy(id)}, h(Icon, {name: 'clear'})))),
    (!groupBy.length || columnDrag) && h('span', {className: 'pg-group-hint'}, locale.dropToGroup));
}

/** The panel behind the toolbar's Columns button. */
export function renderColumnsPanel({grid}) {
  const {changeColumn, columnPanel, columnsButton, locale} = grid;
  if (!grid.showToolbar) return null;
  return h(ColumnPanel, {open: columnPanel, anchor: grid.getColumnsButton, locale, rtl: grid.rtl, onMove: grid.placeColumn,
    onClose: keepFocus => {grid.setColumnPanel(false); if (keepFocus) columnsButton.current?.focus();},
    columns: columnPanel ? grid.arrangedColumns().map((state, _, all) => ({...state, name: grid.nameOf(state.id), locked: !state.hidden && all.filter(item => !item.hidden).length < 2})) : EMPTY,
    onHide: (id, hidden) => changeColumn(id, {hidden}), onPin: (id, pinned) => changeColumn(id, {pinned}),
    onRestore: () => {const saved = grid.columnState; return () => grid.commitColumns(saved);}},
  h('button', {type: 'button', onClick: grid.showAllColumns}, locale.showAllColumns),
  h('button', {type: 'button', onClick: () => grid.autoSizeColumns()}, locale.autoSize),
  h('button', {type: 'button', onClick: () => grid.setColumnState([])}, locale.resetColumns));
}
