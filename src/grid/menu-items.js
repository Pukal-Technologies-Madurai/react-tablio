import {valueOf} from '../core/columns.js';
import {EMPTY, EMPTY_OBJECT} from './shared.js';

/** Entries of the open column menu, in the format ColumnMenu expects. */
export function columnMenuItems(grid) {
  const {aggregations, changeColumn, columnFilters, columnState, columns, displayColumns, groupBy, layout, locale, setSort, sort} = grid;
  const item = layout.items.find(entry => entry.column.id === grid.columnMenu.id), column = item?.column;
  if (!column) return EMPTY;
  // `left` means the start edge. The menu names the side people see.
  const [startSide, endSide] = grid.rtl ? ['Right', 'Left'] : ['Left', 'Right'];
  const {id} = column, name = column.header ?? id, rule = sort.find(entry => entry.id === id);
  const neighbour = step => {const other = layout.items[item.index + step]; return other && !other.column.internal && (other.column.pinned ?? null) === (column.pinned ?? null) ? other.column.id : null;};
  const pin = (side, label, icon) => ({key: `pin-${side}`, label, icon, checked: column.pinned === side, onSelect: () => changeColumn(id, {pinned: column.pinned === side ? null : side})});
  const sortItem = (direction, label, icon) => ({key: direction, label, icon, checked: rule?.direction === direction, onSelect: () => setSort([{id, direction}])});
  const move = (step, label, icon) => {const target = neighbour(step); return {key: icon, label, icon, disabled: !target, onSelect: () => grid.placeColumn(id, target, step < 0 ? 'before' : 'after')};};
  const numeric = [column.editor, column.filterType].includes('number') || typeof valueOf(grid.model[0] ?? EMPTY_OBJECT, column) === 'number';
  const summary = operation => ({key: operation ?? 'none', label: locale[operation ?? 'none'], checked: aggregations?.[id] === operation, onSelect: () => {
    const next = {...aggregations}; delete next[id];
    grid.setAggregations(operation ? {...next, [id]: operation} : next);
  }});
  const anyHidden = columns.some(entry => columnState.find(state => state.id === entry.id)?.hidden ?? entry.hidden);
  return [
    ...(column.sortable === false ? [] : [sortItem('asc', locale.sortAscending, 'up'), sortItem('desc', locale.sortDescending, 'down'),
      ...(rule ? [{key: 'clear-sort', label: locale.clearSort, icon: 'clear', onSelect: () => grid.clearSort(id)}] : [])]),
    ...(columnFilters[id] ? [{key: 'clear-filter', label: locale.clearFilter, icon: 'clear', onSelect: () => grid.updateFilter(id, '')}] : []),
    null,
    ...(grid.canGroup ? [{key: 'group', label: `${groupBy.includes(id) ? locale.ungroup : locale.groupBy} ${name}`, icon: 'group', onSelect: () => grid.toggleGroupBy(id)},
      {key: 'summary', label: aggregations?.[id] ? `${locale.summary}: ${locale[aggregations[id]] ?? aggregations[id]}` : locale.summary, icon: 'sum',
        items: [...(numeric ? ['sum', 'avg', 'min', 'max'] : []), 'count', undefined].map(summary)}] : []),
    null,
    pin('left', locale[`pin${startSide}`], `pin${startSide}`), pin('right', locale[`pin${endSide}`], `pin${endSide}`),
    ...(column.pinned ? [{key: 'unpin', label: locale.unpin, icon: 'clear', onSelect: () => changeColumn(id, {pinned: null})}] : []),
    null,
    move(-1, locale[`move${startSide}`], startSide.toLowerCase()), move(1, locale[`move${endSide}`], endSide.toLowerCase()),
    null,
    ...(column.resizable === false ? [] : [{key: 'size', label: locale.autoSizeColumn, icon: 'size', onSelect: () => grid.autoSizeColumns([id])}]),
    {key: 'hide', label: locale.hideColumn, icon: 'hide', disabled: displayColumns.filter(entry => !entry.internal).length < 2, onSelect: () => changeColumn(id, {hidden: true})},
    ...(anyHidden ? [{key: 'show-all', label: locale.showAllColumns, icon: 'columns', onSelect: grid.showAllColumns}] : []),
    // Keys only have to be unique within one plugin.
    ...grid.plugins.flatMap(plugin => {
      const extra = plugin.getMenuItems?.({columnId: id, column, api: grid.api});
      return extra?.length ? [null, ...extra.map(entry => entry && {...entry, key: `${plugin.name}:${entry.key}`})] : [];
    }),
  ];
}
