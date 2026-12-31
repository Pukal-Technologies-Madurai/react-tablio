export const defaultLocale = Object.freeze({
  rows: 'rows', columns: 'Columns', search: 'Search rows', clearFilters: 'Clear filters',
  filter: 'Filter', all: 'All', selected: 'selected', selectAll: 'Select all rows', selectRow: 'Select row',
  previous: 'Previous', next: 'Next', first: 'First', last: 'Last', page: 'Page', of: 'of', pageSize: 'Rows per page',
  loading: 'Loading…', noRows: 'No rows', retry: 'Retry', unpinned: 'Unpinned', pinLeft: 'Pin left', pinRight: 'Pin right',
  moveLeft: 'Move left', resize: 'Resize', edit: 'Edit', density: 'Density', compact: 'Compact', comfortable: 'Comfortable', spacious: 'Spacious',
  fullscreen: 'Full screen', exitFullscreen: 'Exit full screen', actions: 'Actions', rowNumber: '#',
  expand: 'Expand details', collapse: 'Collapse details', autoSize: 'Auto size columns', resetColumns: 'Reset columns', validating: 'Validating…',
  expandRow: 'Expand row', collapseRow: 'Collapse row',
  moveRow: 'Move row', moveRowSorted: 'Clear sorting to move rows', rowMoved: 'Row moved to position',
  columnMenu: 'Column menu', sortAscending: 'Sort ascending', sortDescending: 'Sort descending', clearSort: 'Clear sort', clearFilter: 'Clear filter',
  unpin: 'Unpin', moveRight: 'Move right', autoSizeColumn: 'Auto size', hideColumn: 'Hide column', showAllColumns: 'Show all columns',
  reorderColumn: 'Reorder', columnMoved: 'moved to position', back: 'Back',
  groupBy: 'Group by', ungroup: 'Ungroup', dropToGroup: 'Drag a column here to group rows', summary: 'Summary', none: 'None',
  sum: 'Sum', avg: 'Average', min: 'Minimum', max: 'Maximum', count: 'Count',
  grid: 'Data grid', pagination: 'Grid pagination', emptyGroup: '(empty)',
  sortedAscending: 'sorted ascending', sortedDescending: 'sorted descending', sortCleared: 'Sorting cleared',
  detailsOpened: 'Details opened', detailsClosed: 'Details closed',
});

/**
 * Fills `{name}` placeholders. A template with plural forms, such as {one, other}, picks one by `count`.
 * Templates are plain data, not functions, so a locale can be passed from a server component.
 */
export function fillTemplate(template, values, code) {
  const text = typeof template === 'string' ? template : template[new Intl.PluralRules(code).select(values.count)] ?? template.other;
  return text.replace(/\{(\w+)\}/g, (all, name) => name in values ? formatNumber(values[name], code) : all);
}
export const formatNumber = (value, code) => value.toLocaleString(code);
