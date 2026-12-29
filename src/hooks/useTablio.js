'use client';
import {useMemo} from 'react';
import {valueOf} from '../core/columns.js';
import {flattenGroups, groupRows} from '../core/grouping.js';
import {withoutDefaultWidths, validateColumnState, resolvedColumnState} from '../core/grid-state.js';
import {assertUniqueRowIds} from '../core/row-ids.js';
import {EMPTY, EMPTY_OBJECT, cellContent} from '../grid/shared.js';
import {useControlled} from './useControlled.js';
import {useEditing} from './useEditing.js';
import {usePagination} from './usePagination.js';
import {useRowModel} from './useRowModel.js';
import {useSelection} from './useSelection.js';
import {useSorting} from './useSorting.js';

const optionsOf = feature => feature && feature !== true ? feature : EMPTY_OBJECT;
const idOf = row => row.id;
const selectable = () => true;

/**
 * The grid's engine without its interface: you render the table, this keeps the state and prepares the rows.
 * Each feature is off until it is `true` or an options object, which can also hand its state to the application.
 */
export function useTablio({rows, columns, getRowId = idOf, manual = false, rowCount, sorting, filtering, grouping, pagination, selection, columnState: controlledColumns, onColumnStateChange, initialColumnState = EMPTY, onCellEdit, onEditError}) {
  const sortOptions = optionsOf(sorting), filterOptions = optionsOf(filtering), groupOptions = optionsOf(grouping), pageOptions = optionsOf(pagination), selectOptions = optionsOf(selection);
  useMemo(() => {
    if (rows.length && getRowId === idOf && rows[0]?.id === undefined) throw new TypeError('Rows without an `id` need getRowId');
    assertUniqueRowIds(rows, getRowId);
  }, [rows, getRowId]);

  const sort = useSorting(sorting ? sortOptions : EMPTY_OBJECT), activeSort = sorting ? sort.sort : EMPTY;
  const [query, storeQuery] = useControlled(filterOptions.query, filterOptions.initialQuery ?? '', filterOptions.onQueryChange);
  const [columnFilters, storeFilters] = useControlled(filterOptions.columnFilters, filterOptions.initialColumnFilters ?? EMPTY_OBJECT, filterOptions.onColumnFiltersChange);
  const model = useRowModel({rows, columns, sort: activeSort, manual, query: filtering ? query : '', columnFilters: filtering ? columnFilters : EMPTY_OBJECT, filterExpression: filtering ? filterOptions.expression : null});

  const [groupBy, storeGroupBy] = useControlled(groupOptions.groupBy, groupOptions.initialGroupBy ?? EMPTY, groupOptions.onGroupByChange);
  const [expanded, setExpanded] = useControlled(groupOptions.expandedIds, () => groupOptions.initialExpandedIds ?? new Set(), groupOptions.onExpandedIdsChange);
  const activeGroups = grouping ? groupBy : EMPTY, {aggregations} = groupOptions;
  const groups = useMemo(() => activeGroups.length ? groupRows(model, columns, {groupBy: activeGroups, aggregations, getRowId}) : null, [model, columns, activeGroups, aggregations, getRowId]);
  const nodes = useMemo(() => groups && flattenGroups(groups, expanded), [groups, expanded]);

  // The server knows the total when it prepares the rows; then `rows` is already the current page.
  const total = manual ? rowCount ?? rows.length : (nodes ?? model).length;
  const paging = usePagination({...pageOptions, rowCount: total});
  const pageRows = useMemo(() => {
    const list = nodes ?? model;
    return pagination && !manual ? list.slice(paging.start, paging.end) : list;
  }, [nodes, model, !pagination, manual, paging.start, paging.end]);

  const {isRowSelectable = selectable, selectAll = 'filtered'} = selectOptions;
  const candidateIds = useMemo(() => {
    if (!selection) return EMPTY;
    const source = selectAll === 'page' ? pageRows.map(item => nodes ? item.row : item).filter(row => row !== undefined) : selectAll === 'all' ? rows : model;
    return source.filter(isRowSelectable).map(getRowId);
  }, [!selection, selectAll, pageRows, nodes, rows, model, isRowSelectable, getRowId]);
  const selected = useSelection({selectedIds: selectOptions.selectedIds, onSelectionChange: selectOptions.onSelectionChange,
    initialSelectedIds: selectOptions.initialSelectedIds, selectionMode: selectOptions.mode, candidateIds});

  const [columnState, setColumnState] = useControlled(controlledColumns, () => withoutDefaultWidths(validateColumnState(initialColumnState, columns), columns), onColumnStateChange);
  const states = useMemo(() => new Map(resolvedColumnState(columns, columnState).map(state => [state.id, state])), [columns, columnState]);
  const visibleColumns = useMemo(() => columns.filter(column => !states.get(column.id).hidden).sort((a, b) => states.get(a.id).order - states.get(b.id).order), [columns, states]);
  const changeColumn = (id, patch) => {
    if (!states.has(id)) throw new Error(`Unknown column ID: ${id}`);
    setColumnState([...columnState.filter(item => item.id !== id), {...columnState.find(item => item.id === id), id, ...patch}]);
  };
  const editing = useEditing({columns, getRowId, onCellEdit, onEditError});

  // Anything that changes which rows match starts again at the first page.
  const restart = change => (...args) => {change(...args); if (pagination) paging.setPage(0);};
  const setColumnFilters = restart(storeFilters);
  const toggleExpanded = id => {
    const next = new Set(expanded === 'all' ? nodes.filter(node => node.type === 'group').map(node => node.id) : expanded);
    if (next.has(id)) next.delete(id); else next.add(id);
    setExpanded(next);
  };

  const headers = visibleColumns.map(column => {
    const canSort = !!sorting && column.sortable !== false, direction = canSort ? sort.getDirection(column.id) : null, label = column.header ?? column.id;
    const toggleSort = event => {if (canSort) sort.toggleSort(column.id, {multi: !!event?.shiftKey});};
    return {id: column.id, column, label, width: states.get(column.id).width, canSort, direction, toggleSort,
      content: column.renderHeader ? column.renderHeader({column, label, direction}) : label,
      /** For the <th>. */
      getHeaderProps: () => ({scope: 'col', 'aria-sort': !canSort ? undefined : direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : 'none'}),
      /** For a <button> inside it. */
      getSortProps: () => ({type: 'button', onClick: toggleSort, disabled: !canSort})};
  });
  const firstIndex = pagination ? paging.start : 0;
  const tableRows = pageRows.map((item, offset) => {
    const index = firstIndex + offset;
    if (nodes && item.type === 'group') return {type: 'group', id: item.id, index, depth: item.depth, columnId: item.columnId, key: item.key, rowCount: item.rowCount, aggregates: item.aggregates,
      isExpanded: expanded === 'all' || expanded.has(item.id), toggleExpanded: () => toggleExpanded(item.id)};
    const row = nodes ? item.row : item, id = getRowId(row), canSelect = !!selection && isRowSelectable(row);
    return {type: 'row', id, index, depth: nodes ? item.depth : 0, row, isSelected: selected.isSelected(id), canSelect,
      toggleSelected: () => {if (canSelect) selected.toggleRow(id);},
      // Cells are built on demand, so rows that a virtualized table does not mount cost nothing.
      getCells: () => visibleColumns.map(column => {
        const value = valueOf(row, column);
        return {id: column.id, column, value, content: cellContent(column, row, value, {rowId: id}), isEditing: editing.isEditing(id, column.id), startEdit: () => editing.startEdit(row, column.id)};
      })};
  });
  return {
    headers, rows: tableRows, columns: visibleColumns, filteredRows: model, rowCount: total,
    sorting: {...sort, sort: activeSort},
    filtering: {query, setQuery: restart(storeQuery), columnFilters, setColumnFilters,
      setColumnFilter: (id, value) => {const next = {...columnFilters, [id]: value}; if (value === '' || value == null) delete next[id]; setColumnFilters(next);},
      clearFilters: () => {storeQuery(''); setColumnFilters({});}},
    grouping: {groupBy: activeGroups, setGroupBy: restart(storeGroupBy), expandedIds: expanded, setExpandedIds: setExpanded, toggleExpanded},
    pagination: paging, selection: selected, editing,
    columnState: {state: columnState, setState: next => setColumnState(validateColumnState(next, columns)), changeColumn,
      all: columns.map(column => ({...states.get(column.id), column, label: column.header ?? column.id, toggleHidden: () => changeColumn(column.id, {hidden: !states.get(column.id).hidden})}))},
  };
}
