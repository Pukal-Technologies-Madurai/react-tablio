'use client';
import React from 'react';
import {Icon} from '../column-ui.js';
import {clamp} from '../grid/shared.js';
import {ColumnFilter, SelectionCheckbox} from './controls.js';
const h = React.createElement;

/** Header rows sit outside the scrolled area, so they follow its horizontal position. */
const renderTrack = (grid, role, children) => h('div', {role, style: {position: 'relative', width: grid.layout.width, transform: `translateX(${grid.rtl ? grid.scroll.left : -grid.scroll.left}px)`}}, children);

function renderHeaderGroupRow({grid, runs, level}) {
  const {scroll} = grid;
  const cells = runs.filter(run => run.pinned ||
    (run.first.left + run.width >= scroll.left - 160 && run.first.left <= scroll.left + scroll.width + 160));
  return h('div', {key: level, role: cells.length ? 'row' : 'presentation', 'aria-rowindex': cells.length ? level + 1 : undefined,
    className: 'sg-header pg-header-groups', style: {height: grid.rowHeight}},
  renderTrack(grid, 'presentation',
    cells.map(run => {
      const {group, first} = run, label = group.header ?? group.id, open = grid.openGroups.has(group.id);
      // Keep the label readable while a wide group is partly scrolled out of view.
      const shift = run.pinned ? 0 : clamp(scroll.left + grid.layout.pinnedLeft - first.left, 0, Math.max(0, run.width - 96));
      return h('div', {role: 'columnheader', key: run.key, className: 'pg-header-group', 'aria-colindex': first.index + 1, 'aria-colspan': run.span,
        style: {...grid.cellStyle(first, true), width: run.width, paddingInlineStart: shift}},
      grid.expandableGroups.has(group.id)
        ? h('button', {type: 'button', 'aria-expanded': open, onClick: () => grid.toggleColumnGroup(group.id)}, label, h('span', {'aria-hidden': true}, open === grid.rtl ? ' ▸' : ' ◂'))
        : h('span', {className: 'pg-header-group-label'}, label));
    })));
}

function renderHeaderCell({grid, item}) {
  const {aggregations, columnMenu, enableColumnMenu, locale, selection, sort} = grid, {column} = item;
  const rule = sort.find(entry => entry.id === column.id), label = column.header ?? column.id;
  const menuOpen = columnMenu.open && columnMenu.id === column.id, hasMenu = enableColumnMenu && !column.internal;
  const selectsAll = item.index === 0 && grid.selectionEnabled && grid.selectionMode === 'multiple' && grid.virtualRowCount === undefined;
  return h('div', {key: column.id, role: 'columnheader', 'aria-colindex': item.index + 1,
    // Otherwise the resize separator's value becomes part of the announced name.
    'aria-label': label, 'data-pg-column': column.internal ? undefined : column.id,
    className: `pg-header-cell${grid.columnDrag?.id === column.id ? ' pg-column-dragging' : ''}${grid.resizing === column.id ? ' pg-resizing' : ''}${menuOpen ? ' pg-menu-open' : ''}`,
    onContextMenu: event => {
      if (!hasMenu || event.target.closest('input')) return;
      event.preventDefault();
      // The keyboard's menu key reports no usable pointer position.
      grid.openColumnMenu(column.id, event.button === 2 && event.clientX ? {x: event.clientX, y: event.clientY} : event.currentTarget);
    },
    onPointerDown: event => grid.startReorder(event, item),
    'aria-sort': rule ? (rule.direction === 'asc' ? 'ascending' : 'descending') : 'none', style: grid.cellStyle(item, true)},
  selectsAll && h(SelectionCheckbox, {className: 'pg-select-all', 'aria-label': locale.selectAll, checked: selection.allSelected,
    mixed: selection.someSelected, disabled: !grid.candidateCount, onChange: selection.toggleAll}),
  h('button', {type: 'button', className: selectsAll ? 'pg-header-with-selection' : undefined,
    // aria-disabled keeps unsortable headers reachable for resizing.
    'aria-disabled': column.sortable === false || undefined, tabIndex: item.index === grid.headerStop ? 0 : -1,
    'aria-keyshortcuts': [column.resizable !== false && 'Shift+ArrowLeft Shift+ArrowRight', hasMenu && 'Alt+ArrowDown'].filter(Boolean).join(' ') || undefined,
    ref: element => {if (element) grid.headerRefs.current.set(item.index, element); else grid.headerRefs.current.delete(item.index);},
    onFocus: () => {if (grid.headerFocus.col !== item.index) grid.setHeaderFocus({col: item.index});},
    onKeyDown: event => grid.headerKeyDown(event, item),
    onClick: event => {if (column.sortable !== false && !grid.suppressClick.current) grid.toggleSort(column.id, {multi: event.shiftKey});},
    'aria-label': column.hideHeader ? column.header : undefined},
  column.hideHeader ? null : h('span', {className: 'pg-header-label'}, column.renderHeader ? column.renderHeader({column, label, direction: rule?.direction ?? null}) : label),
  grid.canGroup && grid.groupBy.length > 0 && aggregations?.[column.id] && h('small', {className: 'pg-header-summary'}, locale[aggregations[column.id]] ?? aggregations[column.id]),
  column.sortable !== false && h('span', {className: `pg-sort${rule ? ` pg-sort-${rule.direction}` : ''}`}, h(Icon, {name: 'up'}), rule && sort.length > 1 && sort.indexOf(rule) + 1)),
  hasMenu && h('button', {type: 'button', tabIndex: -1, className: 'pg-menu-button', title: locale.columnMenu, 'aria-label': `${locale.columnMenu}: ${label}`,
    'aria-haspopup': 'menu', 'aria-expanded': menuOpen,
    onClick: event => {if (menuOpen) grid.closeColumnMenu(true); else {grid.setHeaderFocus({col: item.index}); grid.openColumnMenu(column.id, event.currentTarget);}}}, h(Icon, {name: 'dots'})),
  column.resizable !== false && h('div', {role: 'separator', tabIndex: -1, className: 'pg-resize',
    'aria-label': `${locale.resize} ${label}`, 'aria-orientation': 'vertical',
    'aria-valuemin': column.minWidth ?? 48, 'aria-valuemax': column.maxWidth ?? 2000, 'aria-valuenow': item.width,
    onPointerDown: event => grid.startResize(event, item),
    onKeyDown: event => {if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault(); grid.resizeBy(item, (event.key === 'ArrowLeft') === grid.rtl ? 10 : -10);
    }},
  }));
}

function renderFilterRow({grid}) {
  const {columnFilters, filterHeight} = grid;
  return h('div', {role: 'row', 'aria-rowindex': grid.headerRowCount, className: 'pg-filter-row', style: {height: filterHeight}},
    renderTrack(grid, undefined, grid.visible.map(item => h('div', {role: 'gridcell', 'aria-colindex': item.index + 1, key: item.column.id, className: 'pg-filter-cell', style: {...grid.cellStyle(item, true), height: filterHeight}},
      h(ColumnFilter, {column: item.column, value: columnFilters[item.column.id], locale: grid.locale, onChange: value => grid.updateFilter(item.column.id, value)})))));
}

/** Group headers, column headers and filter inputs. */
export function renderHeaderRows({grid}) {
  return h(React.Fragment, null,
    grid.groupRuns.map((runs, level) => renderHeaderGroupRow({grid, runs, level})),
    h('div', {role: 'row', 'aria-rowindex': grid.groupModel.depth + 1, className: 'sg-header', style: {height: grid.rowHeight}},
      renderTrack(grid, undefined, grid.visible.map(item => renderHeaderCell({grid, item})))),
    grid.showColumnFilters && renderFilterRow({grid}));
}
