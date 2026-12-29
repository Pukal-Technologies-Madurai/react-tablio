import {columnFiltersToExpression} from '../core/column-filters.js';
import {compileFilter} from '../core/filtering.js';
import {migrateGridState, resolvedColumnState, validateColumnState} from '../core/grid-state.js';
import {groupRows} from '../core/grouping.js';
import {EMPTY} from './shared.js';

const isId = id => typeof id === 'string' || typeof id === 'number';

/** Saving a view as JSON and restoring it. */
export function createSavedState(grid) {
  const {columns} = grid;
  const getState = () => ({version: 2, columns: resolvedColumnState(columns, grid.columnState), sort: [...grid.sort],
    query: grid.query, columnFilters: {...grid.columnFilters}, page: grid.page, pageSize: grid.pageSize, density: grid.density, selectedIds: [...grid.selectedIds],
    ...(grid.groupModel.depth && {openColumnGroups: [...grid.openGroups]}),
    ...(grid.canGroup && {groupBy: [...grid.groupBy], aggregations: {...grid.aggregations}}),
    ...(grid.hierarchical && {expandedRowIds: grid.expandedList()}),
    ...(grid.renderDetailPanel && {expandedDetailIds: [...grid.expandedDetails]})});
  const restoreState = saved => {
    const state = migrateGridState(saved);
    // Validate the complete snapshot before applying any fields.
    const nextColumns = validateColumnState(state.columns, columns);
    if (!Array.isArray(state.sort) || state.sort.some(rule => !columns.some(c => c.id === rule.id) || !['asc', 'desc'].includes(rule.direction))) throw new Error('Invalid saved sort');
    if (!Number.isInteger(state.page) || state.page < 0 || !Number.isInteger(state.pageSize) || state.pageSize < 1) throw new Error('Invalid saved pagination');
    if (!['compact', 'comfortable', 'spacious'].includes(state.density) || typeof state.query !== 'string') throw new Error('Invalid saved display state');
    if (!state.columnFilters || typeof state.columnFilters !== 'object' || Array.isArray(state.columnFilters) || Object.values(state.columnFilters).some(v => typeof v !== 'string')) throw new Error('Invalid saved filters');
    if (!Array.isArray(state.selectedIds) || !state.selectedIds.every(isId)) throw new Error('Invalid saved selection');
    if (state.openColumnGroups !== undefined && (!Array.isArray(state.openColumnGroups) || state.openColumnGroups.some(id => typeof id !== 'string'))) throw new Error('Invalid saved column groups');
    for (const ids of [state.expandedRowIds, state.expandedDetailIds]) {
      if (ids !== undefined && (!Array.isArray(ids) || !ids.every(isId))) throw new Error('Invalid saved expanded rows');
    }
    // Checks the columns and the aggregation names without grouping any rows.
    if (state.groupBy !== undefined || state.aggregations !== undefined) groupRows(EMPTY, columns, {groupBy: state.groupBy, aggregations: state.aggregations, getRowId: grid.getRowId});
    compileFilter(columnFiltersToExpression(state.columnFilters, columns), columns);
    grid.commitColumns(nextColumns);
    grid.setSort(state.sort);
    if (grid.canGroup && state.groupBy) grid.updateGroupBy([...state.groupBy]);
    if (grid.canGroup && state.aggregations) grid.setAggregations({...state.aggregations});
    grid.updateQuery(state.query); grid.updateFilters(state.columnFilters); grid.setDensity(state.density); grid.updatePageSize(state.pageSize);
    grid.setPage(state.page);
    grid.setSelectedIds(new Set(state.selectedIds));
    if (state.openColumnGroups) grid.setOpenGroups(new Set(state.openColumnGroups.filter(id => grid.groupModel.byId.has(id))));
    if (state.expandedRowIds) grid.setExpandedIds(new Set(state.expandedRowIds));
    if (state.expandedDetailIds) grid.setDetailIds(new Set(state.expandedDetailIds));
  };
  return {getState, restoreState};
}
