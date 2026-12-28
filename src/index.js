import React, {
  useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore,
} from 'react';
import {buildRowModel, valueOf, windowRange, toCsv} from './core.js';
import {compileFilter, groupRows, flattenGroups, buildTree, flattenTree, pivotRows} from './models.js';
import {ColumnFilter, SelectionCheckbox, columnFiltersToExpression, defaultLocale, resolvedColumnState, validateColumnState, withoutDefaultWidths, parseEditorValue, validateChangesAsync, migrateGridState, optionList} from './grid-options.js';
import {createSizedLayout} from './row-layout.js';
import {rangeBox, fillSeries, fillArea, inBox} from './selection.js';
import {trackPointer} from './drag.js';
import {slide, useBrowserLayoutEffect} from './motion.js';
import {showOnTop} from './popup.js';
import {ColumnMenu, ColumnPanel, Icon} from './column-ui.js';
import {arrangeColumns, fitColumns, placeAt, screenX} from './column-layout.js';
import {colorStyle} from './colors.js';
import {compileColumnGroups, headerGroupRows, resolveColumnGroups} from './header-groups.js';
export * from './core.js';
export * from './models.js';
export {useGridHistory, useBatchEditing} from './editing.js';
export {moveRow} from './drag.js';
export {defaultLocale} from './grid-options.js';
const h = React.createElement;
const EMPTY = Object.freeze([]);
const EMPTY_SET = new Set();
const EMPTY_OBJECT = Object.freeze({});
const selectable = () => true;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const canEdit = (column, row) => typeof column.editable === 'function' ? column.editable(row) : !!column.editable;
const isInteractive = event => event.target !== event.currentTarget &&
  event.target.closest?.('input,select,textarea,button,a,[contenteditable="true"],[role="button"]');

function InlineEditor({row, column, value, onCommit, onCancel, onError, onPendingChange, locale, messageAbove}) {
  const [draft, setDraft] = useState(column.editor === 'checkbox' ? !!value : String(value ?? ''));
  const [error, setError] = useState('');
  const [validating, setValidating] = useState(false);
  const completed = useRef(false), pending = useRef(null), wrapper = useRef(null);
  // Read through refs so an editor can call onChange and onCommit in the same event.
  const latestDraft = useRef(draft), latestCommit = useRef(null);
  const focusInside = useRef(false), pressInside = useRef(false), mounted = useRef(false);
  const settle = () => {pending.current = null; setValidating(false); onPendingChange(false);};
  const fail = cause => {setError(cause instanceof Error ? cause.message : String(cause)); onError?.(cause);};
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (pending.current) {pending.current.abort(); pending.current = null; onPendingChange(false);}
    };
  }, []);
  // A blur commit must not pull focus back from wherever the user went.
  const commit = refocus => {
    if (completed.current || pending.current) return;
    try {
      const parsed = parseEditorValue(column, latestDraft.current, row);
      const message = column.validate?.(parsed, row);
      if (message) throw new Error(message);
      if (!column.validateAsync) {onCommit(parsed, refocus); completed.current = true; return;}
      const controller = new AbortController();
      pending.current = controller; setError(''); setValidating(true); onPendingChange(true);
      Promise.resolve().then(() => column.validateAsync(parsed, row, {signal: controller.signal})).then(result => {
        if (controller.signal.aborted) return;
        if (result) throw new Error(result);
        const keepFocus = focusInside.current || !!wrapper.current?.contains(document.activeElement);
        settle(); onCommit(parsed, keepFocus); completed.current = true;
      }).catch(cause => {if (!controller.signal.aborted) {settle(); fail(cause);}});
    } catch (cause) {fail(cause);}
  };
  latestCommit.current = commit;
  // Changing the draft makes an in-flight answer irrelevant.
  const change = next => {
    if (pending.current) {pending.current.abort(); settle();}
    latestDraft.current = next; setDraft(next); setError('');
  };
  const cancel = () => {completed.current = true; onCancel();};
  // React focus events also bubble from portals, so a popup counts as part of its editor.
  // Safari does not focus a clicked button, so a press inside the popup must also count as staying.
  const commitIfLeft = () => setTimeout(() => {
    if (mounted.current && !focusInside.current && !pressInside.current && document.hasFocus()
      && !wrapper.current?.contains(document.activeElement)) latestCommit.current(false);
  }, 0);
  useEffect(() => {
    if (!column.renderEditor) return;
    const begin = () => {pressInside.current = false;};
    document.addEventListener('pointerdown', begin, true); document.addEventListener('pointerdown', commitIfLeft);
    return () => {document.removeEventListener('pointerdown', begin, true); document.removeEventListener('pointerdown', commitIfLeft);};
  }, []);
  const customProps = column.renderEditor && {
    onPointerDown: () => {pressInside.current = true;},
    onFocus: () => {focusInside.current = true; pressInside.current = false;},
    onBlur: () => {focusInside.current = false; commitIfLeft();},
    onKeyDown: event => {
      event.stopPropagation(); pressInside.current = false;
      if (event.key === 'Escape' && !event.defaultPrevented) cancel();
    },
    onClick: event => event.stopPropagation(), onDoubleClick: event => event.stopPropagation(), onPaste: event => event.stopPropagation(),
  };
  const inputProps = {
      autoFocus: true, 'aria-label': `${locale.edit} ${column.header ?? column.id}`,
      'aria-invalid': !!error, 'aria-busy': validating || undefined,
      onChange: event => change(column.editor === 'checkbox' ? event.target.checked : event.target.value),
      onBlur: () => commit(false),
      onKeyDown: event => {
        event.stopPropagation();
        if (event.key === 'Enter') {event.preventDefault(); commit(true);}
        if (event.key === 'Escape') cancel();
      },
    };
  const editor = column.renderEditor ? column.renderEditor({row, value: draft, onChange: change, onCommit: () => latestCommit.current(true), onCancel: cancel, error, validating})
    : column.editor === 'select' ? h('select', {...inputProps, value: draft}, optionList(column.editorOptions).map(option =>
      h('option', {key: option.key, value: option.key}, option.label)))
    : h('input', {...inputProps, type: column.editor ?? 'text', ...(column.editor === 'checkbox' ? {checked: draft} : {value: draft})});
  return h('div', {...customProps, ref: wrapper, className: `pg-editor${messageAbove ? ' pg-message-above' : ''}`}, editor,
    validating && h('span', {role: 'status', className: 'pg-edit-status'}, locale.validating),
    error && h('span', {role: 'alert', className: 'pg-edit-error'}, error));
}

function assertUniqueRowIds(rows, getRowId) {
  const ids = new Set();
  for (const row of rows) {
    const id = getRowId(row);
    if (!['string', 'number'].includes(typeof id) || (typeof id === 'number' && !Number.isFinite(id))) throw new TypeError('Row IDs must be strings or finite numbers');
    if (ids.has(id)) throw new Error(`Duplicate row ID: ${id}`);
    ids.add(id);
  }
}

/** Application data and commits remain controlled by the caller. */
export function DataGrid({
  rows = EMPTY, columns, getRowId, height = 480, rowHeight: requestedRowHeight, overscan = 5,
  query: controlledQuery, onQueryChange, filters, filterExpression, sort: controlledSort, onSortChange,
  selectedIds: controlledSelected, onSelectionChange, enableRowSelection = false, isRowSelectable = selectable, selectionMode = 'multiple', selectAllMode = 'filtered',
  onCellEdit, onPasteCells, onEditError, ariaLabel = 'Data grid', manual = false, totalRowCount,
  columnState: controlledColumns, onColumnStateChange, showToolbar = false,
  pagination = false, pageSize: controlledPageSize, page: controlledPage, onPageChange, onPageSizeChange, pageSizeOptions,
  groupBy: controlledGroupBy, onGroupByChange, treeParentId, aggregations: controlledAggregations, onAggregationsChange, enableGrouping = false, expandedGroupIds: controlledExpanded,
  onExpandedGroupIdsChange, cellSelection = false, onCellRangeChange,
  loading = false, error, onRetry, apiRef,
  virtualRowCount, getRowAt, onViewportChange,
  showQuickFilter = false, showColumnFilters = false, columnFilters: controlledFilters, onColumnFiltersChange,
  showRowNumbers = false, renderRowActions, onRowClick, onCellClick, onCellContextMenu,
  density: controlledDensity, onDensityChange, showDensitySelector = false, enableFullscreen = false,
  localeText = EMPTY_OBJECT, theme = 'light', colors, renderToolbar, className = '', style, initialState,
  getRowHeight, renderDetailPanel, detailRowHeight = 180, expandedDetailIds: controlledDetails, onExpandedDetailIdsChange,
  pinnedTopRows = EMPTY, pinnedBottomRows = EMPTY,
  columnGroups = EMPTY, openColumnGroupIds: controlledOpenGroups, onOpenColumnGroupIdsChange,
  getCellFormat, enableFillHandle = false, onRowReorder, fillWidth = true, enableColumnMenu = true,
}) {
  const locale = useMemo(() => ({...defaultLocale, ...localeText}), [localeText]);
  const [internalDensity, setDensity] = useState(initialState?.density ?? 'comfortable');
  const density = controlledDensity ?? internalDensity;
  const rowHeight = requestedRowHeight ?? ({compact: 28, comfortable: 36, spacious: 48}[density] ?? 36);
  const [internalPageSize, setPageSize] = useState(initialState?.pageSize ?? 100);
  const pageSize = controlledPageSize ?? internalPageSize;
  const [internalGroupBy, setGroupBy] = useState(initialState?.groupBy ?? EMPTY);
  const [internalAggregations, setAggregations] = useState(initialState?.aggregations ?? EMPTY_OBJECT);
  // Grouping by the user needs every row on the client, and a tree already defines its own hierarchy.
  const canGroup = enableGrouping && !treeParentId && virtualRowCount === undefined;
  const groupBy = controlledGroupBy ?? (canGroup ? internalGroupBy : EMPTY);
  const aggregations = controlledAggregations ?? (canGroup ? internalAggregations : undefined);
  const [internalQuery, setQuery] = useState(initialState?.query ?? '');
  const query = controlledQuery ?? internalQuery;
  const [internalFilters, setFilters] = useState(initialState?.columnFilters ?? EMPTY_OBJECT);
  const columnFilters = controlledFilters ?? internalFilters;
  const [internalSelected, setSelected] = useState(() => new Set(initialState?.selectedIds ?? []));
  const selectedIds = controlledSelected ?? internalSelected;
  const selectionEnabled = enableRowSelection || !!onSelectionChange;
  const [internalDetails, setDetails] = useState(() => new Set(initialState?.expandedDetailIds ?? []));
  const expandedDetails = controlledDetails ?? internalDetails;
  const [fullscreen, setFullscreen] = useState(false);
  const gridRef = useRef(null);
  const toolbarRef = useRef(null);
  const [measuredToolbarHeight, setToolbarHeight] = useState(48);
  if (!Number.isFinite(height) || height < 100 || !Number.isFinite(rowHeight) || rowHeight < 20) {
    throw new RangeError('height must be >= 100 and rowHeight must be >= 20');
  }
  if (typeof getRowId !== 'function') throw new TypeError('getRowId is required');
  if (!Number.isFinite(overscan) || overscan < 0) throw new RangeError('overscan must be finite and nonnegative');
  if (pageSizeOptions?.some(value => !Number.isInteger(value) || value < 1)) throw new RangeError('Page sizes must be positive integers');
  if (renderDetailPanel && virtualRowCount !== undefined) throw new Error('Detail panels currently require client rows');
  if (!Number.isFinite(detailRowHeight) || detailRowHeight < 20) throw new RangeError('detailRowHeight must be at least 20');
  if (!Number.isInteger(pageSize) || pageSize < 1) throw new RangeError('pageSize must be a positive integer');
  if (virtualRowCount !== undefined && (!Number.isSafeInteger(virtualRowCount) || virtualRowCount < 0)) {
    throw new RangeError('virtualRowCount must be a nonnegative safe integer');
  }
  if (virtualRowCount !== undefined && (pagination || groupBy.length || treeParentId)) {
    throw new Error('Remote virtual rows require server-side pagination/grouping');
  }
  const [internalSort, setSort] = useState(initialState?.sort ?? EMPTY);
  const [internalColumns, setColumns] = useState(() => withoutDefaultWidths(validateColumnState(initialState?.columns ?? EMPTY, columns), columns));
  const [internalPage, setPage] = useState(initialState?.page ?? 0);
  const [internalExpanded, setExpanded] = useState(() => new Set(initialState?.expandedRowIds ?? []));
  const [scroll, setScroll] = useState({top: 0, physicalTop: 0, left: 0, width: 800, measured: false});
  const [focus, setFocus] = useState({row: 0, col: 0});
  const [range, setRange] = useState(null);
  const [editing, setEditing] = useState(null);
  const viewport = useRef(null), pendingFocus = useRef(false);
  const validationPending = useRef(false), pasteRequest = useRef(null), previousCount = useRef(0);
  const [pasting, setPasting] = useState(false);
  const [fillPreview, setFillPreview] = useState(null), [rowDrop, setRowDrop] = useState(null), [announcement, setAnnouncement] = useState('');
  const latest = useRef(null);
  const [headerFocus, setHeaderFocus] = useState({col: 0});
  /** {id, index} while a header is dragged; index is its place among the other columns of its pinned section. */
  const [columnDrag, setColumnDrag] = useState(null), [resizing, setResizing] = useState(null);
  const [columnMenu, setColumnMenu] = useState({open: false, token: 0}), [columnPanel, setColumnPanel] = useState(false);
  const ghostRef = useRef(null), groupBarRef = useRef(null), columnsButton = useRef(null), getColumnsButton = useRef(() => columnsButton.current).current, returnFocus = useRef(null), painted = useRef(null);
  const pendingHeader = useRef(false), headerRefs = useRef(new Map()), suppressClick = useRef(false);
  const groupModel = useMemo(() => compileColumnGroups(columnGroups, columns), [columnGroups, columns]);
  const [internalOpenGroups, setOpenGroups] = useState(() => new Set(initialState?.openColumnGroups ??
    [...groupModel.byId.values()].filter(group => group.openByDefault).map(group => group.id)));
  const openGroups = controlledOpenGroups ?? internalOpenGroups;
  const cellRefs = useRef(new Map()), dragCleanup = useRef(null);
  const sort = controlledSort ?? internalSort;
  const columnState = controlledColumns ?? internalColumns;
  const expanded = controlledExpanded ?? internalExpanded;
  const canReorderRows = !!onRowReorder;
  const allColumns = useMemo(() => [
    // Pinned and ordered first, so the handles stay beside the row however columns are arranged.
    ...(canReorderRows ? [{id: '__pg_drag', header: locale.moveRow, hideHeader: true, width: 44 + (selectionEnabled ? 24 : 0) + (renderDetailPanel ? 32 : 0), sortable: false, filterable: false, resizable: false, internal: true, pinned: 'left', order: -Infinity}] : []),
    ...(showRowNumbers ? [{id: '__pg_row_number', header: locale.rowNumber, width: 72, sortable: false, filterable: false, internal: true}] : []),
    ...columns,
    ...(renderRowActions ? [{id: '__pg_actions', header: locale.actions, width: 160, sortable: false, filterable: false, internal: true, render: renderRowActions}] : []),
  ], [columns, showRowNumbers, renderRowActions, canReorderRows, selectionEnabled, !renderDetailPanel, locale]);

  // Validate identity once for each immutable input, never on every scroll frame.
  useMemo(() => assertUniqueRowIds(rows, getRowId), [rows, getRowId]);
  // A pinned row may intentionally repeat a body row, so each section is checked separately.
  useMemo(() => assertUniqueRowIds(pinnedTopRows, getRowId), [pinnedTopRows, getRowId]);
  useMemo(() => assertUniqueRowIds(pinnedBottomRows, getRowId), [pinnedBottomRows, getRowId]);

  const {displayColumns, expandableGroups} = useMemo(() => {
    const ids = new Set();
    for (const column of allColumns) {
      if (typeof column.id !== 'string' || !column.id) throw new TypeError('Column IDs must be nonempty strings');
      if (ids.has(column.id)) throw new Error(`Duplicate column ID: ${column.id}`);
      ids.add(column.id);
    }
    const states = new Map(columnState.map(item => [item.id, item]));
    const pinOrder = value => value === 'left' ? 0 : value === 'right' ? 2 : 1;
    const resolved = allColumns.map((column, index) => ({...column, ...states.get(column.id), originalIndex: index}));
    const groupState = resolveColumnGroups(groupModel, resolved, openGroups);
    return {expandableGroups: groupState.expandable, displayColumns: resolved
      .filter(column => !column.hidden && !groupState.hidden.has(column.id))
      .sort((a, b) => pinOrder(a.pinned) - pinOrder(b.pinned) || (a.order ?? a.originalIndex) - (b.order ?? b.originalIndex))};
  }, [allColumns, columnState, groupModel, openGroups]);
  const activeFilter = useMemo(() => ({type: 'and', conditions: [
    ...(filterExpression ? [filterExpression] : []), columnFiltersToExpression(columnFilters, columns),
  ]}), [filterExpression, columnFilters, columns]);
  const filteredRows = useMemo(() => {
    if (manual || (!filterExpression && !Object.keys(columnFilters).length)) return rows;
    return rows.filter(compileFilter(activeFilter, columns));
  }, [rows, columns, activeFilter, filterExpression, columnFilters, manual]);
  // Quick search should find the text people see, so labelled options are searched by label.
  const searchColumns = useMemo(() => columns.map(column => {
    if (column.searchText || ![column.filterOptions, column.editorOptions].some(list => list?.some(option => option?.label !== undefined))) return column;
    const labels = new Map(optionList(column.editorOptions).concat(optionList(column.filterOptions)).map(option => [option.key, option.label]));
    return {...column, searchText: row => {const value = valueOf(row, column); return labels.get(String(value)) ?? String(value ?? '');}};
  }), [columns]);
  const model = useMemo(() => manual ? rows : buildRowModel(filteredRows, searchColumns, {sort, filters, query}),
    [rows, filteredRows, searchColumns, sort, filters, query, manual]);
  const hierarchy = useMemo(() => {
    if (treeParentId) {
      // Validate the source tree, then retain ancestors of matching descendants.
      const tree = buildTree(rows, {getRowId, getParentId: treeParentId});
      let treeRows = model;
      if (model.length !== rows.length) {
        const source = new Map(rows.map(row => [getRowId(row), row]));
        const keep = new Set(model.map(getRowId));
        for (const row of model) {
          let parent = treeParentId(row);
          while (parent != null && !keep.has(parent)) {
            keep.add(parent);
            parent = treeParentId(source.get(parent));
          }
        }
        // Sort ancestors together with matches so siblings keep their order.
        treeRows = buildRowModel(rows.filter(row => keep.has(getRowId(row))), columns, {sort});
      }
      const visibleTree = treeRows === rows ? tree : buildTree(treeRows, {getRowId, getParentId: treeParentId});
      return visibleTree;
    }
    return groupBy.length ? groupRows(model, columns, {groupBy, aggregations, getRowId}) : null;
  }, [rows, model, columns, sort, groupBy, treeParentId, aggregations, getRowId]);
  // A match inside a closed branch must be visible, so a search opens every branch that holds one.
  // Rows closed during that search are remembered only until it changes.
  const searching = !!treeParentId && !manual && (!!query || Object.values(columnFilters).some(Boolean));
  const searchToken = useMemo(() => ({}), [query, columnFilters]);
  const [searchClosed, setSearchClosed] = useState({token: null, ids: EMPTY_SET});
  const branchIds = useMemo(() => new Set(treeParentId ? rows.map(treeParentId).filter(id => id != null) : []), [rows, treeParentId]);
  const openIds = useMemo(() => !searching ? expanded
    : searchClosed.token === searchToken ? new Set([...branchIds].filter(id => !searchClosed.ids.has(id))) : 'all',
  [searching, expanded, searchClosed, searchToken, branchIds]);
  const nodes = useMemo(() => {
    if (!hierarchy) return null;
    return treeParentId ? flattenTree(hierarchy, openIds)
      .map(node => ({...node, type: 'row', treeChildren: node.children.length > 0}))
      : flattenGroups(hierarchy, openIds);
  }, [hierarchy, openIds, treeParentId]);
  const sourceCount = virtualRowCount ?? nodes?.length ?? model.length;
  const requestedPage = controlledPage ?? internalPage;
  const pageCount = Math.max(1, Math.ceil(sourceCount / pageSize));
  const page = clamp(requestedPage, 0, pageCount - 1);
  const pageOffset = pagination ? page * pageSize : 0;
  const dataCount = pagination ? Math.max(0, Math.min(pageSize, sourceCount - pageOffset)) : sourceCount;
  const baseEntryAt = index => {
    const sourceIndex = index + pageOffset;
    if (nodes) return nodes[sourceIndex];
    const row = getRowAt ? getRowAt(sourceIndex) : model[sourceIndex];
    return row === undefined ? {type: 'loading', id: `loading:${sourceIndex}`, depth: 0}
      : {type: 'row', row, id: getRowId(row), depth: 0};
  };
  const detailEntries = useMemo(() => {
    if (!renderDetailPanel || !expandedDetails.size) return null;
    const result = [];
    for (let index = 0; index < dataCount; index++) {
      const entry = baseEntryAt(index);
      result.push({...entry, dataIndex: index + pageOffset});
      if (entry.type === 'row' && expandedDetails.has(entry.id)) result.push({type: 'detail', id: entry.id, row: entry.row, dataIndex: index + pageOffset});
    }
    return result;
  }, [renderDetailPanel, expandedDetails, dataCount, pageOffset, nodes, model, getRowId]);
  const count = detailEntries?.length ?? dataCount;
  // Pinned rows extend the row index space: negatives above the body, count and up below it.
  const topCount = pinnedTopRows.length, bottomCount = pinnedBottomRows.length;
  const firstRow = 0 - topCount, lastRow = Math.max(firstRow, count + bottomCount - 1);
  const isBodyRow = index => index >= 0 && index < count;
  const pinnedEntry = (section, row) => row === undefined ? undefined
    : {type: 'pinned', section, row, rowId: getRowId(row), id: `${section}:${getRowId(row)}`, depth: 0};
  const entryAt = index => index < 0 ? pinnedEntry('top', pinnedTopRows[index + topCount])
    : index >= count ? pinnedEntry('bottom', pinnedBottomRows[index - count])
    : detailEntries ? detailEntries[index] : baseEntryAt(index);
  // Variable heights (detail panels or getRowHeight) need a prefix layout; fixed rows stay O(1).
  const detailLayout = useMemo(() => {
    if (!detailEntries && !getRowHeight) return null;
    return createSizedLayout(count, index => {
      const entry = detailEntries ? detailEntries[index] : baseEntryAt(index);
      if (entry?.type === 'detail') return detailRowHeight;
      if (getRowHeight && entry?.type === 'row') {
        const size = getRowHeight({row: entry.row, rowId: entry.id, index: entry.dataIndex ?? index + pageOffset});
        if (Number.isFinite(size) && size >= 20) return size;
      }
      return rowHeight;
    });
    // baseEntryAt reads the dependencies listed here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detailEntries, getRowHeight, count, rowHeight, detailRowHeight, nodes, model, getRowAt, pageOffset, getRowId]);
  const rowOffset = index => detailLayout ? detailLayout.offset(index) : index * rowHeight;
  const rowSize = index => detailLayout && index >= 0 && index < count ? detailLayout.height(index) : rowHeight;
  const footerHeight = pagination ? 40 : 0;
  const hasToolbar = showToolbar || showQuickFilter || showDensitySelector || enableFullscreen || renderToolbar;
  const toolbarHeight = hasToolbar ? measuredToolbarHeight : 0;
  const filterHeight = showColumnFilters ? 40 : 0;
  const groupBarHeight = canGroup ? 44 : 0;
  const headerRowCount = groupModel.depth + (showColumnFilters ? 2 : 1);
  // Two extra pixels hold the divider between a pinned section and the body.
  const pinnedHeight = size => size ? size * rowHeight + 2 : 0;
  const [fullscreenHeight, setFullscreenHeight] = useState(height);
  const effectiveHeight = fullscreen ? fullscreenHeight : height;
  const bodyHeight = Math.max(1, effectiveHeight - rowHeight * (groupModel.depth + 1) - footerHeight - toolbarHeight - groupBarHeight - filterHeight
    - pinnedHeight(topCount) - pinnedHeight(bottomCount));
  const logicalHeight = detailLayout?.total ?? count * rowHeight;
  const physicalHeight = Math.min(logicalHeight, 8_000_000);
  const scrollScale = Math.max(1, (logicalHeight - bodyHeight) / Math.max(1, physicalHeight - bodyHeight));
  const {start, end} = detailLayout ? {
    start: Math.max(0, detailLayout.indexAt(scroll.top) - Math.floor(overscan)),
    end: Math.min(count, detailLayout.indexAt(scroll.top + bodyHeight) + Math.floor(overscan) + 1),
  } : windowRange(count, scroll.top, bodyHeight, rowHeight, overscan);
  // Before the first measurement the width is a guess, and stretching to it would make the columns jump.
  const availableWidth = fillWidth && scroll.measured ? scroll.width : 0;
  const layout = useMemo(() => {
    const defaults = new Map(allColumns.map(column => [column.id, column.width])), sized = new Map(columnState.map(item => [item.id, item.width]));
    return fitColumns(displayColumns, availableWidth, column => !column.internal
      // A width equal to the default counts as unset, so restored state still fills the grid.
      && (sized.get(column.id) === undefined || (sized.get(column.id) === (defaults.get(column.id) ?? 160) && resizing !== column.id)));
  }, [displayColumns, availableWidth, allColumns, columnState, resizing]);
  // While a header is dragged the other columns make room for it. Indexes stay the same until the drop.
  const view = useMemo(() => columnDrag?.index === undefined ? layout : arrangeColumns(layout, columnDrag.id, columnDrag.index), [layout, columnDrag]);
  const visible = view.items.filter(item => item.column.pinned ||
    (item.left + item.width >= scroll.left - 160 && item.left <= scroll.left + scroll.width + 160));
  const groupRuns = useMemo(() => headerGroupRows(view.ordered, groupModel), [view, groupModel]);
  const syncScroll = useCallback(() => {
    const el = viewport.current;
    if (el) setScroll({measured: true, width: el.clientWidth, physicalTop: el.scrollTop,
      top: el.scrollTop * scrollScale, left: el.scrollLeft});
  }, [scrollScale]);
  useEffect(() => {
    if (!fullscreen) return;
    const resize = () => setFullscreenHeight(window.innerHeight);
    const key = event => {if (event.key === 'Escape') {setFullscreen(false); gridRef.current?.querySelector('.pg-fullscreen-toggle')?.focus();}};
    resize(); window.addEventListener('resize', resize); window.addEventListener('keydown', key);
    return () => {window.removeEventListener('resize', resize); window.removeEventListener('keydown', key);};
  }, [fullscreen]);
  useEffect(() => {
    if (!hasToolbar || !toolbarRef.current) return;
    const measure = () => {
      const next = toolbarRef.current?.getBoundingClientRect().height;
      if (next > 0) setToolbarHeight(Math.ceil(next));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const observer = new ResizeObserver(measure); observer.observe(toolbarRef.current);
    return () => observer.disconnect();
  }, [hasToolbar]);
  useBrowserLayoutEffect(() => {
    const el = viewport.current;
    syncScroll();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', syncScroll);
      return () => window.removeEventListener('resize', syncScroll);
    }
    const observer = new ResizeObserver(syncScroll);
    observer.observe(el);
    return () => observer.disconnect();
  }, [syncScroll]);
  useEffect(() => () => {dragCleanup.current?.(); pasteRequest.current?.abort();}, []);
  useEffect(() => {onViewportChange?.({start: start + pageOffset, end: end + pageOffset});},
    [start, end, pageOffset, onViewportChange]);
  useEffect(() => {
    // A filtered/page-changed model may be shorter than the prior scroll position.
    const el = viewport.current;
    const limit = Math.max(0, physicalHeight - bodyHeight);
    if (el && el.scrollTop > limit) {el.scrollTop = limit; syncScroll();}
  }, [physicalHeight, bodyHeight, syncScroll]);
  useEffect(() => {
    // A leftover effect from an earlier render must not consume a newer request, so moves name their target.
    if (pendingFocus.current === true || pendingFocus.current === focus) {
      const cell = cellRefs.current.get(`${focus.row}:${focus.col}`);
      if (cell) {cell.focus({preventScroll: true}); pendingFocus.current = false;}
    }
  }, [focus, start, end, scroll.left, editing]);
  useEffect(() => {
    const button = pendingHeader.current === headerFocus && headerRefs.current.get(headerFocus.col);
    if (button) {button.focus({preventScroll: true}); pendingHeader.current = false;}
  }, [headerFocus, scroll.left]);
  useEffect(() => {
    setRange(null); setEditing(null);
    const oldCount = previousCount.current;
    previousCount.current = count;
    setFocus(previous => {
      // Bottom rows are indexed after the body, so follow them when the body length changes.
      const row = bottomCount && previous.row > 0 && previous.row >= oldCount ? previous.row - oldCount + count : previous.row;
      const next = {row: clamp(row, firstRow, lastRow), col: clamp(previous.col, 0, Math.max(0, displayColumns.length - 1))};
      if (entryAt(next.row)?.type === 'detail') next.row = Math.max(0, next.row - 1);
      if (previous.row === next.row && previous.col === next.col) return previous;
      // Only follow a focused cell; header, toolbar and filter controls keep their own focus.
      const active = document.activeElement;
      pendingFocus.current = !!active?.closest?.('.sg-cell') && !!gridRef.current?.contains(active);
      return next;
    });
  }, [model, displayColumns, page, count]);

  const updateSelection = next => {
    if (controlledSelected === undefined) setSelected(next);
    onSelectionChange?.(next);
  };
  const selectionCandidates = useMemo(() => {
    if (!selectionEnabled || virtualRowCount !== undefined) return EMPTY;
    const source = selectAllMode === 'all' ? rows : selectAllMode === 'page'
      ? Array.from({length: dataCount}, (_, index) => baseEntryAt(index)).filter(entry => entry.type === 'row').map(entry => entry.row) : model;
    return source.filter(isRowSelectable).map(getRowId);
  }, [selectionEnabled, virtualRowCount, selectAllMode, rows, model, nodes, page, count, isRowSelectable, getRowId]);
  const selectedCandidateCount = useMemo(() => selectionCandidates.reduce((sum, id) => sum + Number(selectedIds.has(id)), 0), [selectionCandidates, selectedIds]);
  const selectAll = () => {
    const next = new Set(selectedIds), remove = selectedCandidateCount === selectionCandidates.length;
    for (const id of selectionCandidates) {if (remove) next.delete(id); else next.add(id);}
    updateSelection(next);
  };
  const setDetailIds = next => {
    if (controlledDetails === undefined) setDetails(next);
    onExpandedDetailIdsChange?.(next);
  };
  const toggleDetails = id => {
    const next = new Set(expandedDetails);
    if (next.has(id)) next.delete(id); else next.add(id);
    setDetailIds(next);
  };
  const resetPage = () => {if (controlledPage === undefined) setPage(0); onPageChange?.(0);};
  const updateQuery = next => {if (controlledQuery === undefined) setQuery(next); onQueryChange?.(next); resetPage();};
  const updateFilters = next => {if (controlledFilters === undefined) setFilters(next); onColumnFiltersChange?.(next); resetPage();};
  const updateDensity = next => {if (controlledDensity === undefined) setDensity(next); onDensityChange?.(next);};
  const updatePageSize = next => {if (controlledPageSize === undefined) setPageSize(next); onPageSizeChange?.(next); resetPage();};

  const commitColumns = next => {if (controlledColumns === undefined) setColumns(next); onColumnStateChange?.(next);};
  const changeColumns = patches => {
    const existing = new Map(columnState.map(item => [item.id, item]));
    commitColumns([...columnState.filter(item => !(item.id in patches)),
      ...Object.entries(patches).map(([id, patch]) => ({id, ...existing.get(id), ...patch}))]);
  };
  const changeColumn = (id, patch) => changeColumns({[id]: patch});
  const updateGroupBy = next => {if (controlledGroupBy === undefined) setGroupBy(next); onGroupByChange?.(next); resetPage();};
  const updateAggregations = next => {if (controlledAggregations === undefined) setAggregations(next); onAggregationsChange?.(next);};
  const toggleGroupBy = id => updateGroupBy(groupBy.includes(id) ? groupBy.filter(item => item !== id) : [...groupBy, id]);
  const nameOf = id => {const column = columns.find(item => item.id === id); return column?.header ?? id;};
  /** Every data column with its pinned section, in display order; hidden ones keep their place. */
  const arrangedColumns = () => {
    const states = resolvedColumnState(columns, columnState), section = {left: 0, right: 2};
    return states.sort((a, b) => (section[a.pinned] ?? 1) - (section[b.pinned] ?? 1) || a.order - b.order);
  };
  const placeColumn = (id, targetId, position) => {
    const before = arrangedColumns().map(item => item.id), ordered = before.filter(item => item !== id);
    if (id === targetId || ordered.length === before.length || !ordered.includes(targetId)) return;
    ordered.splice(ordered.indexOf(targetId) + (position === 'after' ? 1 : 0), 0, id);
    if (ordered.every((item, index) => item === before[index])) return;
    const states = new Map(columnState.map(item => [item.id, item]));
    commitColumns(ordered.map((item, order) => ({...states.get(item), id: item, order})));
    setAnnouncement(`${nameOf(id)} ${locale.columnMoved} ${ordered.indexOf(id) + 1}`);
  };
  const setExpandedIds = next => {
    if (controlledExpanded === undefined) setExpanded(next);
    onExpandedGroupIdsChange?.(next);
  };
  const expandedList = () => expanded !== 'all' ? [...expanded]
    : treeParentId ? [...branchIds] : nodes.filter(node => node.type === 'group').map(node => node.id);
  const toggleGroup = id => {
    const next = new Set(searching ? searchClosed.token === searchToken ? searchClosed.ids : [] : expandedList());
    if (next.has(id)) next.delete(id); else next.add(id);
    if (searching) {setSearchClosed({token: searchToken, ids: next}); return;}
    setExpandedIds(next);
  };
  const updateOpenGroups = next => {
    if (controlledOpenGroups === undefined) setOpenGroups(next);
    onOpenColumnGroupIdsChange?.(next);
  };
  const toggleColumnGroup = id => {
    const next = new Set(openGroups);
    if (next.has(id)) next.delete(id); else next.add(id);
    updateOpenGroups(next);
  };
  const selectRow = entry => {
    if (entry.type !== 'row' || !isRowSelectable(entry.row)) return;
    const next = selectionMode === 'single' ? new Set() : new Set(selectedIds);
    if (selectedIds.has(entry.id)) next.delete(entry.id); else next.add(entry.id);
    updateSelection(next);
  };
  const changePage = next => {
    next = clamp(next, 0, pageCount - 1);
    if (controlledPage === undefined) setPage(next);
    onPageChange?.(next);
    viewport.current.scrollTop = 0;
    syncScroll();
  };
  const revealColumn = index => {
    const el = viewport.current, item = layout.items[index];
    if (!item || item.column.pinned) return;
    if (item.left < el.scrollLeft + layout.pinnedLeft) el.scrollLeft = Math.max(0, item.left - layout.pinnedLeft);
    else if (item.left + item.width > el.scrollLeft + el.clientWidth - layout.pinnedRight) {
      el.scrollLeft = item.left + item.width - el.clientWidth + layout.pinnedRight;
    }
  };
  const focusHeader = index => {
    const next = {col: clamp(index, 0, Math.max(0, layout.items.length - 1))};
    pendingHeader.current = next;
    setHeaderFocus(next);
    revealColumn(next.col); syncScroll();
  };
  const moveFocus = (row, col, extend = false) => {
    if (!Number.isFinite(row) || !Number.isFinite(col)) throw new RangeError('Focus indices must be finite');
    row = Math.floor(row); col = Math.floor(col);
    const next = {row: clamp(row, firstRow, lastRow), col: clamp(col, 0, Math.max(0, layout.items.length - 1))};
    // Cell ranges stay within body rows.
    if (cellSelection && extend && isBodyRow(focus.row)) next.row = clamp(next.row, 0, count - 1);
    if (entryAt(next.row)?.type === 'detail') next.row = next.row > focus.row && next.row + 1 < count ? next.row + 1 : Math.max(0, next.row - 1);
    pendingFocus.current = next;
    setFocus(next);
    if (!isBodyRow(next.row)) setRange(null);
    else if (cellSelection) {
      const selection = {anchor: extend && isBodyRow(focus.row) ? (range?.anchor ?? focus) : next, focus: next};
      setRange(selection); onCellRangeChange?.(selection);
    }
    const el = viewport.current;
    if (isBodyRow(next.row)) {
      const top = rowOffset(next.row), logicalTop = el.scrollTop * scrollScale;
      if (top < logicalTop) el.scrollTop = top / scrollScale;
      else if (top + rowSize(next.row) > logicalTop + bodyHeight) el.scrollTop = (top + rowSize(next.row) - bodyHeight) / scrollScale;
    }
    revealColumn(next.col);
    syncScroll();
  };
  const beginEdit = (entry, column) => {
    // Replacing an editor that is still validating would silently discard its value.
    if (validationPending.current) return;
    if (entry.type === 'row' && canEdit(column, entry.row) && onCellEdit) setEditing({id: entry.id, columnId: column.id});
  };
  const copySelection = async () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return false;
    const a = range?.anchor ?? focus, b = range?.focus ?? focus;
    const lines = [];
    for (let rowIndex = Math.min(a.row, b.row); rowIndex <= Math.max(a.row, b.row); rowIndex++) {
      const entry = entryAt(rowIndex);
      if (entry?.type !== 'row' && entry?.type !== 'pinned') continue;
      lines.push(layout.items.slice(Math.min(a.col, b.col), Math.max(a.col, b.col) + 1)
        .map(({column}) => String(valueOf(entry.row, column) ?? '').replace(/[\t\r\n]/g, ' ')).join('\t'));
    }
    await navigator.clipboard.writeText(lines.join('\n'));
    return true;
  };
  const setColumnState = next => {
    commitColumns(validateColumnState(next, columns));
  };
  const autoSizeColumns = (ids = columns.map(column => column.id), sampleSize = 100) => {
    if (!Number.isInteger(sampleSize) || sampleSize < 1 || sampleSize > 1000) throw new RangeError('Auto-size sample must be 1–1000');
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    if (ctx) ctx.font = getComputedStyle(gridRef.current).font || '14px sans-serif';
    const measure = value => ctx ? ctx.measureText(String(value ?? '')).width : String(value ?? '').length * 8;
    const next = resolvedColumnState(columns, columnState).map(state => {
      if (!ids.includes(state.id)) return state;
      const column = columns.find(item => item.id === state.id);
      let width = measure(column.header ?? column.id) + 48;
      for (const row of [...pinnedTopRows, ...pinnedBottomRows, ...model.slice(0, sampleSize)]) width = Math.max(width, measure(valueOf(row, column)) + 32);
      return {...state, width: clamp(Math.ceil(width), column.minWidth ?? 48, column.maxWidth ?? 2000)};
    });
    setColumnState(next);
  };
  const hierarchical = !!(groupBy.length || treeParentId);
  const isExpandable = entry => entry.type === 'group' || !!entry.treeChildren;
  const isExpanded = entry => openIds === 'all' || openIds.has(entry.id);
  const getState = () => ({version: 2, columns: resolvedColumnState(columns, columnState), sort: [...sort],
    query, columnFilters: {...columnFilters}, page, pageSize, density, selectedIds: [...selectedIds],
    ...(groupModel.depth && {openColumnGroups: [...openGroups]}),
    ...(canGroup && {groupBy: [...groupBy], aggregations: {...aggregations}}),
    ...(hierarchical && {expandedRowIds: expandedList()}),
    ...(renderDetailPanel && {expandedDetailIds: [...expandedDetails]})});
  const restoreState = saved => {
    const state = migrateGridState(saved);
    // Validate the complete snapshot before applying any fields.
    const nextColumns = validateColumnState(state.columns, columns);
    if (!Array.isArray(state.sort) || state.sort.some(rule => !columns.some(c => c.id === rule.id) || !['asc', 'desc'].includes(rule.direction))) throw new Error('Invalid saved sort');
    if (!Number.isInteger(state.page) || state.page < 0 || !Number.isInteger(state.pageSize) || state.pageSize < 1) throw new Error('Invalid saved pagination');
    if (!['compact', 'comfortable', 'spacious'].includes(state.density) || typeof state.query !== 'string') throw new Error('Invalid saved display state');
    if (!state.columnFilters || typeof state.columnFilters !== 'object' || Array.isArray(state.columnFilters) || Object.values(state.columnFilters).some(v => typeof v !== 'string')) throw new Error('Invalid saved filters');
    if (!Array.isArray(state.selectedIds) || state.selectedIds.some(id => !['string', 'number'].includes(typeof id))) throw new Error('Invalid saved selection');
    if (state.openColumnGroups !== undefined && (!Array.isArray(state.openColumnGroups) || state.openColumnGroups.some(id => typeof id !== 'string'))) throw new Error('Invalid saved column groups');
    for (const ids of [state.expandedRowIds, state.expandedDetailIds]) {
      if (ids !== undefined && (!Array.isArray(ids) || ids.some(id => !['string', 'number'].includes(typeof id)))) throw new Error('Invalid saved expanded rows');
    }
    // Checks the columns and the aggregation names without grouping any rows.
    if (state.groupBy !== undefined || state.aggregations !== undefined) groupRows(EMPTY, columns, {groupBy: state.groupBy, aggregations: state.aggregations, getRowId});
    compileFilter(columnFiltersToExpression(state.columnFilters, columns), columns);
    setColumnState(nextColumns);
    if (controlledSort === undefined) setSort(state.sort); onSortChange?.(state.sort);
    if (canGroup && state.groupBy) updateGroupBy([...state.groupBy]);
    if (canGroup && state.aggregations) updateAggregations({...state.aggregations});
    updateQuery(state.query); updateFilters(state.columnFilters); updateDensity(state.density); updatePageSize(state.pageSize);
    if (controlledPage === undefined) setPage(state.page); onPageChange?.(state.page);
    updateSelection(new Set(state.selectedIds));
    if (state.openColumnGroups) updateOpenGroups(new Set(state.openColumnGroups.filter(id => groupModel.byId.has(id))));
    if (state.expandedRowIds) setExpandedIds(new Set(state.expandedRowIds));
    if (state.expandedDetailIds) setDetailIds(new Set(state.expandedDetailIds));
  };
  const getExportData = ({selectedOnly = false} = {}) => {
    if (virtualRowCount !== undefined) throw new Error('Export remote rows through your datasource or server');
    return {rows: selectedOnly ? model.filter(row => selectedIds.has(getRowId(row))) : model, columns: displayColumns.filter(column => !column.internal)};
  };
  useEffect(() => {
    if (!apiRef) return;
    apiRef.current = {
      scrollToRow: index => moveFocus(Number.isFinite(index) ? clamp(index, 0, Math.max(0, count - 1)) : index, focus.col),
      setColumnState, autoSizeColumns, getState, restoreState,
      getDisplayedRowCount: () => count,
      getColumnState: () => resolvedColumnState(columns, columnState),
      getExportData,
      exportCsv: options => {
        const data = getExportData(options);
        return toCsv(data.rows, data.columns, options);
      },
      copySelection,
    };
    return () => {apiRef.current = null;};
  });
  const firstDataIndex = displayColumns.findIndex(column => !column.internal);
  const resizeTo = (item, width) => {
    const patches = {};
    // Stretched columns before this one keep their size, so its edge stays under the pointer. Later ones take up the change.
    for (const other of layout.items) if (other.index < item.index && other.stretched) patches[other.column.id] = {width: other.width};
    patches[item.column.id] = {width: clamp(Math.round(width), item.column.minWidth ?? 48, item.column.maxWidth ?? 2000)};
    changeColumns(patches);
  };
  const resizeBy = (item, delta) => resizeTo(item, item.width + delta);
  const updateSort = rules => {if (controlledSort === undefined) setSort(rules); onSortChange?.(rules);};
  const openColumnMenu = (id, anchor) => setColumnMenu(({token}) => ({open: true, token: token + 1, id, anchor}));
  const headerCell = element => element.closest('[role=columnheader]');
  const menuItems = () => {
    const item = layout.items.find(entry => entry.column.id === columnMenu.id), column = item?.column;
    if (!column) return EMPTY;
    const {id} = column, name = column.header ?? id, rule = sort.find(entry => entry.id === id);
    const neighbour = step => {const other = layout.items[item.index + step]; return other && !other.column.internal && (other.column.pinned ?? null) === (column.pinned ?? null) ? other.column.id : null;};
    const pin = (side, label, icon) => ({key: `pin-${side}`, label, icon, checked: column.pinned === side, onSelect: () => changeColumn(id, {pinned: column.pinned === side ? null : side})});
    const sortItem = (direction, label, icon) => ({key: direction, label, icon, checked: rule?.direction === direction, onSelect: () => updateSort([{id, direction}])});
    const move = (step, label, icon) => {const target = neighbour(step); return {key: icon, label, icon, disabled: !target, onSelect: () => placeColumn(id, target, step < 0 ? 'before' : 'after')};};
    const numeric = [column.editor, column.filterType].includes('number') || typeof valueOf(model[0] ?? EMPTY_OBJECT, column) === 'number';
    const summary = operation => ({key: operation ?? 'none', label: locale[operation ?? 'none'], checked: aggregations?.[id] === operation, onSelect: () => {
      const next = {...aggregations}; delete next[id];
      updateAggregations(operation ? {...next, [id]: operation} : next);
    }});
    const anyHidden = columns.some(entry => columnState.find(state => state.id === entry.id)?.hidden ?? entry.hidden);
    return [
      ...(column.sortable === false ? [] : [sortItem('asc', locale.sortAscending, 'up'), sortItem('desc', locale.sortDescending, 'down'),
        ...(rule ? [{key: 'clear-sort', label: locale.clearSort, icon: 'clear', onSelect: () => updateSort(sort.filter(entry => entry.id !== id))}] : [])]),
      ...(columnFilters[id] ? [{key: 'clear-filter', label: locale.clearFilter, icon: 'clear', onSelect: () => {const next = {...columnFilters}; delete next[id]; updateFilters(next);}}] : []),
      null,
      ...(canGroup ? [{key: 'group', label: `${groupBy.includes(id) ? locale.ungroup : locale.groupBy} ${name}`, icon: 'group', onSelect: () => toggleGroupBy(id)},
        {key: 'summary', label: aggregations?.[id] ? `${locale.summary}: ${locale[aggregations[id]] ?? aggregations[id]}` : locale.summary, icon: 'sum',
          items: [...(numeric ? ['sum', 'avg', 'min', 'max'] : []), 'count', undefined].map(summary)}] : []),
      null,
      pin('left', locale.pinLeft, 'pinLeft'), pin('right', locale.pinRight, 'pinRight'),
      ...(column.pinned ? [{key: 'unpin', label: locale.unpin, icon: 'clear', onSelect: () => changeColumn(id, {pinned: null})}] : []),
      null,
      move(-1, locale.moveLeft, 'left'), move(1, locale.moveRight, 'right'),
      null,
      ...(column.resizable === false ? [] : [{key: 'size', label: locale.autoSizeColumn, icon: 'size', onSelect: () => autoSizeColumns([id])}]),
      {key: 'hide', label: locale.hideColumn, icon: 'hide', disabled: displayColumns.filter(entry => !entry.internal).length < 2, onSelect: () => changeColumn(id, {hidden: true})},
      ...(anyHidden ? [{key: 'show-all', label: locale.showAllColumns, icon: 'columns', onSelect: showAllColumns}] : []),
    ];
  };
  const showAllColumns = () => changeColumns(Object.fromEntries(columns.map(column => [column.id, {hidden: false}])));
  const closeColumnMenu = keepFocus => {
    setColumnMenu(current => ({...current, open: false}));
    // The column may move or disappear with the chosen action, so its header is found again after that render.
    if (keepFocus) returnFocus.current = {id: columnMenu.id, index: headerFocus.col};
  };
  useEffect(() => {
    const target = returnFocus.current;
    if (!target) return;
    returnFocus.current = null;
    const found = layout.items.findIndex(item => item.column.id === target.id);
    focusHeader(found < 0 ? target.index : found);
  });
  const headerKeyDown = (event, item) => {
    if (enableColumnMenu && !item.column.internal && event.altKey && event.key === 'ArrowDown') {
      event.preventDefault(); openColumnMenu(item.column.id, headerCell(event.currentTarget)); return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const step = {ArrowLeft: -1, ArrowRight: 1}[event.key];
    if (step && event.shiftKey) {if (item.column.resizable !== false) resizeBy(item, step * 10);}
    else if (step) focusHeader(item.index + step);
    else if (event.key === 'Home') focusHeader(0);
    else if (event.key === 'End') focusHeader(layout.items.length - 1);
    else if (event.key === 'ArrowDown' && count + topCount + bottomCount) moveFocus(firstRow, item.index);
    else return;
    event.preventDefault();
  };
  const keyDown = (event, rowIndex, item, entry) => {
    const key = event.key;
    if (canReorderRows && event.altKey && (key === 'ArrowUp' || key === 'ArrowDown') && entry.type === 'row'
      && (!isInteractive(event) || event.target.closest('.pg-drag-handle'))) {
      event.preventDefault();
      const step = key === 'ArrowUp' ? -1 : 1;
      let index = rowIndex + step;
      if (entryAt(index)?.type === 'detail') index += step;
      if (isBodyRow(index) && reorderRow({id: entry.id, index, position: step < 0 ? 'before' : 'after'})) moveFocus(index, item.index);
      return;
    }
    if (isInteractive(event)) return;
    if (canFill && range && (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && ['d', 'r'].includes(key.toLowerCase())) {
      const box = rangeBox(range), down = key.toLowerCase() === 'd';
      if (down ? box.bottom > box.top : box.right > box.left) {
        event.preventDefault();
        if (down) fillCells({...box, bottom: box.top}, {...box, top: box.top + 1, axis: 'row', backwards: false});
        else fillCells({...box, right: box.left}, {...box, left: box.left + 1, axis: 'col', backwards: false});
        return;
      }
    }
    if ((event.ctrlKey || event.metaKey) && key.toLowerCase() === 'c') {
      event.preventDefault(); copySelection().catch(onEditError ?? (() => {})); return;
    }
    if (key === 'Enter' || key === 'F2') {event.preventDefault(); beginEdit(entry, item.column); return;}
    if (key === ' ' && selectionEnabled) {event.preventDefault(); selectRow(entry); return;}
    if (key === 'Tab' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const size = layout.items.length, next = rowIndex * size + item.index + (event.shiftKey ? -1 : 1);
      const row = Math.floor(next / size);
      if (row >= firstRow && row <= lastRow) {event.preventDefault(); moveFocus(row, next - row * size);}
      return;
    }
    if (hierarchical && item.index === firstDataIndex && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey) {
      if (key === 'ArrowRight' && isExpandable(entry) && !isExpanded(entry)) {event.preventDefault(); toggleGroup(entry.id); return;}
      if (key === 'ArrowLeft' && isExpandable(entry) && isExpanded(entry)) {event.preventDefault(); toggleGroup(entry.id); return;}
      if (key === 'ArrowLeft' && entry.depth > 0) {
        let parent = rowIndex - 1;
        while (parent >= 0 && (entryAt(parent).type === 'detail' || entryAt(parent).depth >= entry.depth)) parent--;
        if (parent >= 0) {event.preventDefault(); moveFocus(parent, item.index); return;}
      }
    }
    const pageRows = Math.max(1, Math.floor(bodyHeight / rowHeight));
    const commands = {
      ArrowDown: [rowIndex + 1, item.index], ArrowUp: [rowIndex - 1, item.index],
      ArrowLeft: [rowIndex, item.index - 1], ArrowRight: [rowIndex, item.index + 1],
      // Stop at the body edge before stepping into a pinned section.
      PageDown: [rowIndex < count - 1 ? Math.min(count - 1, Math.max(rowIndex + 1, detailLayout && isBodyRow(rowIndex)
        ? detailLayout.indexAt(rowOffset(rowIndex) + bodyHeight) - 1 : rowIndex + pageRows)) : rowIndex + 1, item.index],
      PageUp: [rowIndex > 0 ? Math.max(0, Math.min(rowIndex - 1, detailLayout && isBodyRow(rowIndex)
        ? detailLayout.indexAt(Math.max(0, rowOffset(rowIndex) - bodyHeight)) + 1 : rowIndex - pageRows)) : rowIndex - 1, item.index],
      Home: [event.ctrlKey || event.metaKey ? 0 : rowIndex, 0],
      End: [event.ctrlKey || event.metaKey ? count - 1 : rowIndex, layout.items.length - 1],
    };
    if (commands[key]) {
      const destination = commands[key];
      if (entryAt(destination[0])?.type === 'detail') destination[0] += key === 'ArrowUp' || key === 'PageUp' ? -1 : 1;
      event.preventDefault(); moveFocus(...destination, event.shiftKey);
    }
  };
  const cellStyle = (item, header = false, height = rowHeight) => ({
    position: 'absolute', width: item.width, height, left: screenX(item, scroll) + scroll.left,
    zIndex: item.column.pinned ? 2 : 0,
    ...(item.column.pinned && {backgroundColor: header ? 'var(--pg-header)' : 'var(--pg-background)'}),
  });
  /** Checks every {entry, column, read} target, then proposes them together. An error commits nothing. */
  const proposeChanges = targets => {
    pasteRequest.current?.abort();
    try {
      const changes = [], checks = [];
      for (const {entry, column, read} of targets) {
        if (entry?.type !== 'row' || !canEdit(column, entry.row)) continue;
        const value = read(entry.row);
        const message = column.validate?.(value, entry.row);
        if (message) throw new Error(message);
        changes.push({id: entry.id, row: entry.row, columnId: column.id, value});
        if (column.validateAsync) checks.push(signal => column.validateAsync(value, entry.row, {signal}));
      }
      // Commit the validated batch once; an error never partially commits it.
      if (!checks.length) {onPasteCells(changes); return;}
      const controller = new AbortController();
      pasteRequest.current = controller; setPasting(true);
      validateChangesAsync(checks, controller.signal).then(() => {
        if (!controller.signal.aborted) onPasteCells(changes);
      }).catch(cause => {if (!controller.signal.aborted) onEditError?.(cause);}).finally(() => {
        if (pasteRequest.current !== controller) return;
        controller.abort(); pasteRequest.current = null; setPasting(false);
      });
    } catch (cause) {onEditError?.(cause);}
  };
  const pasteCells = event => {
    if (!onPasteCells || isInteractive(event)) return;
    const text = event.clipboardData?.getData('text/plain');
    if (text == null) return;
    event.preventDefault();
    if (!isBodyRow(focus.row)) return;
    try {
      if (text.length > 10_000_000) throw new RangeError('Paste text exceeds 10 MB');
      const lines = text.replaceAll('\r\n', '\n').replace(/\n$/, '').split('\n');
      if (lines.length > 10000) throw new RangeError('Paste supports at most 10000 rows per operation');
      const targets = [];
      for (let r = 0; r < lines.length && focus.row + r < count; r++) {
        const entry = entryAt(focus.row + r);
        lines[r].split('\t').forEach((value, c) => {
          const column = displayColumns[focus.col + c];
          if (column) targets.push({entry, column, read: row => parseEditorValue(column, value, row)});
        });
      }
      proposeChanges(targets);
    } catch (cause) {onEditError?.(cause);}
  };
  const canFill = enableFillHandle && cellSelection && !!onPasteCells;
  const fillCells = (source, area) => {
    if (!area) return;
    const span = (from, to) => Array.from({length: to - from + 1}, (_, index) => from + index);
    if (area.bottom - area.top >= 10000) {onEditError?.(new RangeError('Fill supports at most 10000 rows per operation')); return;}
    const rowsBetween = (top, bottom) => span(top, bottom).map(entryAt).filter(entry => entry?.type === 'row');
    const columnsBetween = (left, right) => displayColumns.slice(left, right + 1).filter(column => !column.internal);
    const nearestFirst = list => area.backwards ? list.reverse() : list;
    const targets = [];
    if (area.axis === 'row') {
      const from = rowsBetween(source.top, source.bottom), to = nearestFirst(rowsBetween(area.top, area.bottom));
      if (from.length) for (const column of columnsBetween(source.left, source.right)) {
        const values = fillSeries(from.map(entry => valueOf(entry.row, column)), to.length, area.backwards);
        to.forEach((entry, index) => targets.push({entry, column, read: () => values[index]}));
      }
    } else {
      const from = columnsBetween(source.left, source.right), to = nearestFirst(columnsBetween(area.left, area.right));
      if (from.length) for (const entry of rowsBetween(source.top, source.bottom)) {
        const values = fillSeries(from.map(column => valueOf(entry.row, column)), to.length, area.backwards);
        // Another column may store another type, so the value is read as if it had been pasted.
        to.forEach((column, index) => targets.push({entry, column, read: row => parseEditorValue(column, String(values[index] ?? ''), row)}));
      }
    }
    if (targets.length) proposeChanges(targets);
  };
  // A drag outlives the render it began in, so it reads the current rows and range through this ref.
  latest.current = {
    fill: cell => {if (range && canFill) fillCells(rangeBox(range), fillArea(rangeBox(range), cell));},
    preview: cell => range && canFill ? fillArea(rangeBox(range), cell) : null,
    drop: target => reorderRow(target),
    canDrop: target => dropDestination(target) !== null,
  };
  const cellAtPoint = pointer => {
    // Pinned rows and headers are outside the viewport and are never targets.
    const cell = document.elementFromPoint(pointer.clientX, pointer.clientY)?.closest?.('.sg-cell');
    if (!cell || !viewport.current?.contains(cell)) return null;
    return {row: Number(cell.parentElement.dataset.pgRow), col: Number(cell.getAttribute('aria-colindex')) - 1, element: cell};
  };
  const startFill = event => {
    if (event.button !== 0) return;
    event.preventDefault(); event.stopPropagation();
    dragCleanup.current?.();
    let cell = null;
    dragCleanup.current = trackPointer({pointerId: event.pointerId, viewport: viewport.current,
      onMove: pointer => {cell = cellAtPoint(pointer) ?? cell; setFillPreview(latest.current.preview(cell));},
      onDrop: () => latest.current.fill(cell),
      onEnd: () => setFillPreview(null)});
  };
  // Moving rows only makes sense while the grid shows them in the application's own order.
  const canMoveRows = canReorderRows && !sort.length && !hierarchical && virtualRowCount === undefined;
  /** Null when the move would change nothing. */
  const dropDestination = ({id, index, position}) => {
    const target = entryAt(index);
    if (!canMoveRows || target?.type !== 'row' || target.id === id) return null;
    let neighbour = index + (position === 'after' ? 1 : -1);
    if (entryAt(neighbour)?.type === 'detail') neighbour += position === 'after' ? 1 : -1;
    return isBodyRow(neighbour) && entryAt(neighbour)?.id === id ? null : target;
  };
  const reorderRow = ({id, index, position}) => {
    const target = dropDestination({id, index, position}), row = model.find(item => getRowId(item) === id);
    if (!target || !row) return false;
    onRowReorder({id, row, targetId: target.id, targetRow: target.row, position});
    const from = model.indexOf(row), to = model.indexOf(target.row);
    setAnnouncement(`${locale.rowMoved} ${to + (from < to ? 0 : 1) + (position === 'after' ? 1 : 0)}`);
    return true;
  };
  const startRowDrag = (event, entry) => {
    if (event.button !== 0 || !canMoveRows) return;
    event.preventDefault();
    dragCleanup.current?.();
    let target = null;
    dragCleanup.current = trackPointer({pointerId: event.pointerId, viewport: viewport.current,
      onMove: pointer => {
        const cell = cellAtPoint(pointer);
        if (!cell) return;
        const box = cell.element.getBoundingClientRect();
        target = {id: entry.id, index: cell.row, position: pointer.clientY > box.top + box.height / 2 ? 'after' : 'before'};
        setRowDrop(latest.current.canDrop(target) ? target : {id: entry.id});
      },
      onDrop: () => {if (target) latest.current.drop(target);},
      onEnd: () => setRowDrop(null)});
  };
  const startResize = (event, item) => {
    if (event.button !== 0) return;
    event.preventDefault();
    dragCleanup.current?.();
    const x = event.clientX;
    setResizing(item.column.id);
    const move = pointer => resizeTo(item, item.width + pointer.clientX - x);
    const finish = () => {
      setResizing(null);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', finish); window.removeEventListener('pointercancel', finish);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', finish); window.addEventListener('pointercancel', finish);
    dragCleanup.current = finish;
  };
  // Pointer events cover mouse, pen and touch; HTML drag events are unreliable on touch screens.
  const ghostPoint = useRef(null);
  const moveGhost = () => {
    if (ghostRef.current) ghostRef.current.style.transform = `translate(${ghostPoint.current.x + 12}px, ${ghostPoint.current.y + 10}px)`;
  };
  useBrowserLayoutEffect(() => {if (columnDrag) {showOnTop(ghostRef.current); moveGhost();}}, [!columnDrag]);
  const startReorder = (event, item) => {
    suppressClick.current = false;
    if (event.button !== 0 || item.column.internal || event.target.closest('.pg-resize,.pg-menu-button,input')) return;
    dragCleanup.current?.();
    const {clientX: x, clientY: y, pointerId} = event, {id} = item.column, el = viewport.current;
    const grabbed = x - el.getBoundingClientRect().left - screenX(item, {left: el.scrollLeft, width: el.clientWidth});
    let dragging = false, place = null;
    dragCleanup.current = trackPointer({pointerId, viewport: el, axis: 'x',
      onMove: pointer => {
        dragging ||= Math.hypot(pointer.clientX - x, pointer.clientY - y) > 6;
        if (!dragging) return false;
        const bar = canGroup && groupBarRef.current?.getBoundingClientRect();
        const overBar = bar && pointer.clientY >= bar.top && pointer.clientY <= bar.bottom && pointer.clientX >= bar.left && pointer.clientX <= bar.right;
        const next = overBar ? {id, group: true} : {id, ...placeAt(layout, item, pointer.clientX - el.getBoundingClientRect().left - grabbed, {left: el.scrollLeft, width: el.clientWidth})};
        if (!place || place.group !== next.group || place.index !== next.index) setColumnDrag(next);
        place = next;
        ghostPoint.current = {x: pointer.clientX, y: pointer.clientY}; moveGhost();
      },
      onDrop: () => {
        if (!dragging) return;
        // The click that follows a drag must not sort the column.
        suppressClick.current = true;
        setTimeout(() => {suppressClick.current = false;}, 0);
        if (place.group) {if (!groupBy.includes(id)) toggleGroupBy(id);}
        else if (place.target) placeColumn(id, place.target, place.position);
      },
      onEnd: () => setColumnDrag(null)});
  };
  const activeRow = clamp(focus.row, firstRow, lastRow);
  // Keep one reachable cell when the focused row or column is scrolled out of the DOM.
  let tabRow = activeRow;
  if (isBodyRow(activeRow) && (activeRow < start || activeRow >= end)) {
    tabRow = Math.min(end - 1, start + (start ? Math.floor(overscan) : 0));
    if (entryAt(tabRow)?.type === 'detail') tabRow--;
  }
  const inView = col => visible.some(item => item.index === col) ? col : visible[0]?.index;
  const tabCol = inView(Math.min(focus.col, layout.items.length - 1)), headerStop = inView(headerFocus.col);
  const bodyAriaOffset = headerRowCount + topCount + pageOffset + 1;
  const selectedBox = range && rangeBox(range);
  const renderRow = (entry, index, top, ariaRowIndex) => {
    const rowPinned = entry.type === 'pinned' ? entry.section : undefined;
    const rowId = entry.rowId ?? entry.id, hasData = entry.type === 'row' || !!rowPinned;
    const pinnedInfo = rowPinned && {rowPinned};
    if (entry.type === 'detail') {
      return h('div', {role: 'row', key: `detail:${entry.id}`, className: 'pg-detail-row',
        'aria-rowindex': ariaRowIndex,
        style: {position: 'absolute', top, height: detailRowHeight, width: Math.max(layout.width, scroll.width)}},
      h('div', {role: 'gridcell', 'aria-colspan': displayColumns.length, style: {position: 'sticky', left: 0, width: scroll.width || '100%', height: '100%', overflow: 'auto'}},
        h('div', {role: 'region', 'aria-label': `${locale.expand}: ${entry.id}`}, renderDetailPanel({row: entry.row, rowId: entry.id}))));
    }
    return h('div', {
      role: 'row', key: `${entry.type}:${entry.id}`, 'aria-rowindex': ariaRowIndex,
      'aria-selected': entry.type === 'row' && (selectionEnabled || selectedIds.size) ? selectedIds.has(entry.id) : undefined,
      'aria-level': !rowPinned && hierarchical ? entry.depth + 1 : undefined,
      'aria-expanded': isExpandable(entry) ? isExpanded(entry) : undefined,
      className: `sg-row${entry.type === 'row' && editing?.id === entry.id ? ' pg-editing' : ''}${entry.type === 'group' ? ' pg-group' : ''}${rowPinned ? ' pg-pinned-row' : ''}${rowDrop?.id === entry.id && entry.type === 'row' ? ' pg-row-dragging' : ''}${rowDrop?.index === index ? ` pg-row-drop-${rowDrop.position}` : ''}`,
      'data-pg-row': index,
      onClick: event => {if (hasData && !isInteractive(event)) onRowClick?.({row: entry.row, rowId, event, ...pinnedInfo});},
      style: {position: 'absolute', top,
        width: Math.max(layout.width, scroll.width), height: rowPinned ? rowHeight : rowSize(index)},
    }, visible.map(item => {
      const column = item.column;
      const value = hasData ? valueOf(entry.row, column) : entry.aggregates?.[column.id];
      const isEditing = entry.type === 'row' && editing?.id === entry.id && editing?.columnId === column.id;
      const inRange = inBox(selectedBox, index, item.index);
      const format = hasData && !column.internal ? getCellFormat?.({row: entry.row, rowId, columnId: column.id, value, ...pinnedInfo}) : undefined;
      // Toggles leave focus on the cell, where arrow keys work.
      const toggle = () => {
        const target = {row: index, col: item.index};
        toggleGroup(entry.id); pendingFocus.current = target; setFocus(target);
      };
      let content;
      if (entry.type === 'loading') content = h('span', {className: 'pg-loading-cell'}, locale.loading);
      else if (rowPinned && column.internal) content = '';
      else if (column.id === '__pg_drag') content = entry.type === 'row' && h('button', {type: 'button', tabIndex: -1, className: 'pg-drag-handle',
        'aria-label': `${locale.moveRow} ${entry.id}`, 'aria-disabled': !canMoveRows || undefined, title: canMoveRows ? locale.moveRow : locale.moveRowSorted,
        onPointerDown: event => startRowDrag(event, entry)}, h('span', {'aria-hidden': true}, '⠿'));
      else if (column.id === '__pg_row_number') content = (entry.dataIndex ?? index + pageOffset) + 1;
      else if (entry.type === 'group' && item.index === firstDataIndex) content = h('button', {
        type: 'button', tabIndex: -1, className: 'pg-group-toggle', style: {paddingLeft: 8 + entry.depth * 16},
        'aria-expanded': isExpanded(entry), onClick: toggle,
      }, h('span', {className: 'pg-chevron', 'aria-hidden': true}, '▸'), ' ', String(entry.key ?? '(empty)'), ` (${entry.rowCount})`);
      else if (isEditing) content = h(InlineEditor, {
        key: `${entry.id}:${column.id}`, row: entry.row, column, value, onError: onEditError, locale,
        // Near the bottom edge the message would be clipped, so it opens upwards.
        messageAbove: rowOffset(index) - scroll.top > bodyHeight / 2,
        onPendingChange: value => {validationPending.current = value;},
        onCommit: (next, refocus) => {onCellEdit({id: entry.id, row: entry.row, columnId: column.id, value: next}); setEditing(null); if (refocus) pendingFocus.current = true;},
        onCancel: () => {setEditing(null); pendingFocus.current = true;},
      });
      else content = hasData && column.render
        ? column.render({row: entry.row, value, rowId, ...pinnedInfo})
        : column.format ? column.format(value, entry.row) : String(value ?? '');
      if (treeParentId && entry.type === 'row' && item.index === firstDataIndex) {
        content = h('div', {className: 'pg-tree-cell', style: {paddingLeft: entry.depth * 16}},
          entry.treeChildren ? h('button', {type: 'button', tabIndex: -1, className: 'pg-group-toggle pg-tree-toggle',
            'aria-label': isExpanded(entry) ? locale.collapseRow : locale.expandRow, 'aria-expanded': isExpanded(entry), onClick: toggle,
          }, h('span', {className: 'pg-chevron', 'aria-hidden': true}, '▸')) : h('span', {className: 'pg-tree-toggle'}),
          h('div', {className: 'pg-tree-content'}, content));
      }
      return h('div', {
        role: 'gridcell', key: column.id, 'aria-colindex': item.index + 1,
        tabIndex: index === tabRow && item.index === tabCol ? 0 : -1,
        className: `sg-cell${columnDrag?.id === column.id ? ' pg-column-dragging' : ''}${inRange ? ' pg-cell-selected' : ''}${inBox(fillPreview, index, item.index) ? ' pg-fill-preview' : ''}${format?.className ? ` ${format.className}` : ''}`,
        title: format?.title, 'aria-keyshortcuts': column.id === '__pg_drag' ? 'Alt+ArrowUp Alt+ArrowDown' : undefined,
        // Formatting cannot override the geometry, but its color replaces the pinned background.
        style: {...format?.style, ...cellStyle(item, false, rowPinned ? rowHeight : rowSize(index)),
          ...(format?.style?.backgroundColor && {backgroundColor: format.style.backgroundColor})},
        ref: element => {const key = `${index}:${item.index}`; if (element) cellRefs.current.set(key, element); else cellRefs.current.delete(key);},
        onFocus: () => setFocus({row: index, col: item.index}),
        onClick: event => {if (isInteractive(event)) return; setFocus({row: index, col: item.index});
          if (hasData) onCellClick?.({row: entry.row, rowId, columnId: column.id, value, event, ...pinnedInfo});
          if (rowPinned) setRange(null);
          else if (cellSelection) {
          const next = {anchor: event.shiftKey && range ? range.anchor : {row: index, col: item.index}, focus: {row: index, col: item.index}};
          setRange(next); onCellRangeChange?.(next);
        }},
        onKeyDown: event => keyDown(event, index, item, entry),
        onDoubleClick: event => {if (!isInteractive(event)) beginEdit(entry, column);},
        onContextMenu: event => {if (hasData) onCellContextMenu?.({row: entry.row, rowId, columnId: column.id, value, event, ...pinnedInfo});},
      }, item.index === 0 && selectionEnabled && entry.type === 'row' && h('input', {
        type: 'checkbox', className: 'pg-select', checked: selectedIds.has(entry.id),
        disabled: !isRowSelectable(entry.row), 'aria-label': `${locale.selectRow} ${entry.id}`,
        onChange: () => selectRow(entry), onDoubleClick: event => event.stopPropagation(),
      }), item.index === 0 && renderDetailPanel && entry.type === 'row' && h('button', {
        className: 'pg-detail-toggle', type: 'button', 'aria-expanded': expandedDetails.has(entry.id),
        'aria-label': `${expandedDetails.has(entry.id) ? locale.collapse : locale.expand} ${entry.id}`,
        onClick: () => toggleDetails(entry.id),
      }, expandedDetails.has(entry.id) ? '−' : '+'), content,
      canFill && selectedBox && !isEditing && index === selectedBox.bottom && item.index === selectedBox.right &&
        h('div', {className: 'pg-fill-handle', 'aria-hidden': true, onPointerDown: startFill, onClick: event => event.stopPropagation(), onDoubleClick: event => event.stopPropagation()}));
    }));
  };
  const visibleRows = [];
  for (let index = start; index < end; index++) {
    const entry = entryAt(index);
    if (entry) visibleRows.push(renderRow(entry, index, rowOffset(index) - scroll.top + scroll.physicalTop, index + bodyAriaOffset));
  }
  const motionKey = useMemo(() => view.ordered.map(item => `${item.column.id}:${item.column.pinned ?? ''}`).join('\n'), [view]);
  const sortKey = `${sort.map(rule => `${rule.id}:${rule.direction}`)}|${groupBy}`;
  useBrowserLayoutEffect(() => {
    const now = {view, motionKey, sortKey, openIds, count, visibleRows, top: scroll.physicalTop, measured: scroll.measured}, before = painted.current;
    painted.current = now;
    if (!before?.measured || !scroll.measured) return;
    const root = gridRef.current, moves = [];
    if (before.motionKey !== motionKey) {
      const from = new Map(before.view.items.map(item => [item.column.id, screenX(item, scroll)]));
      const steps = view.items.map(item => {const x = from.get(item.column.id); return x === undefined ? {fade: true} : {dx: x - screenX(item, scroll)};});
      for (const element of root.querySelectorAll('[aria-colindex]:not(.pg-header-group)')) moves.push({element, ...steps[element.getAttribute('aria-colindex') - 1]});
    } else if (before.top === scroll.physicalTop && (before.sortKey !== sortKey || (hierarchical && before.openIds !== openIds && before.count !== count))) {
      const from = new Map(before.visibleRows.map(row => [row.key, row.props.style.top]));
      const steps = new Map(visibleRows.map(row => [String(row.props['data-pg-row']), from.has(row.key) ? {dy: from.get(row.key) - row.props.style.top} : {fade: true}]));
      for (const element of viewport.current.querySelectorAll('[data-pg-row]')) moves.push({element, ...steps.get(element.dataset.pgRow)});
    }
    if (moves.length) slide(moves);
  });
  const dataRowTotal = (totalRowCount ?? sourceCount) + (count - dataCount);
  const renderPinnedRows = (section, rowsToPin, firstIndex, firstAriaIndex) => rowsToPin.length > 0 &&
    h('div', {role: 'rowgroup', className: `pg-pinned-rows pg-pinned-${section}`, style: {height: pinnedHeight(rowsToPin.length)}},
      h('div', {role: 'presentation', style: {position: 'relative', width: layout.width, transform: `translateX(${-scroll.left}px)`}},
        rowsToPin.map((row, offset) => renderRow(pinnedEntry(section, row), firstIndex + offset, offset * rowHeight, firstAriaIndex + offset))));
  const renderGroupRow = (runs, level) => {
    const cells = runs.filter(run => run.pinned ||
      (run.first.left + run.width >= scroll.left - 160 && run.first.left <= scroll.left + scroll.width + 160));
    return h('div', {key: level, role: cells.length ? 'row' : 'presentation', 'aria-rowindex': cells.length ? level + 1 : undefined,
      className: 'sg-header pg-header-groups', style: {height: rowHeight}},
    h('div', {role: 'presentation', style: {position: 'relative', width: layout.width, transform: `translateX(${-scroll.left}px)`}},
      cells.map(run => {
        const {group, first} = run, label = group.header ?? group.id, open = openGroups.has(group.id);
        // Keep the label readable while a wide group is partly scrolled out of view.
        const shift = run.pinned ? 0 : clamp(scroll.left + layout.pinnedLeft - first.left, 0, Math.max(0, run.width - 96));
        return h('div', {role: 'columnheader', key: run.key, className: 'pg-header-group', 'aria-colindex': first.index + 1, 'aria-colspan': run.span,
          style: {...cellStyle(first, true), width: run.width, paddingLeft: shift}},
        expandableGroups.has(group.id)
          ? h('button', {type: 'button', 'aria-expanded': open, onClick: () => toggleColumnGroup(group.id)}, label, h('span', {'aria-hidden': true}, open ? ' ◂' : ' ▸'))
          : h('span', {className: 'pg-header-group-label'}, label));
      })));
  };
  return h('div', {
    ref: gridRef, className: `sg-grid pg-theme-${theme}${fullscreen ? ' pg-fullscreen' : ''}${columnDrag ? ' pg-dragging-column' : ''} ${className}`,
    style: {...colorStyle(colors, theme), ...style, height: effectiveHeight}, onPaste: pasteCells,
  },
  hasToolbar && h('div', {ref: toolbarRef, className: 'pg-toolbar'},
    h('span', {'aria-live': 'polite'}, `${(groupBy.length && !treeParentId ? model.length : sourceCount).toLocaleString()} ${locale.rows}`),
    selectionEnabled && h('span', {'aria-live': 'polite'}, `${selectedIds.size} ${locale.selected}`),
    showQuickFilter && h('input', {type: 'search', 'aria-label': locale.search, placeholder: locale.search, value: query,
      onChange: event => updateQuery(event.target.value)}),
    showDensitySelector && h('select', {'aria-label': locale.density, value: density, onChange: event => updateDensity(event.target.value)},
      ['compact', 'comfortable', 'spacious'].map(value => h('option', {key: value, value}, locale[value]))),
    renderToolbar?.({selectedIds, rowCount: sourceCount, clearFilters: () => {updateQuery(''); updateFilters({});}}),
    enableFullscreen && h('button', {type: 'button', className: 'pg-fullscreen-toggle', 'aria-pressed': fullscreen,
      onClick: () => {setFullscreenHeight(window.innerHeight); setFullscreen(value => !value);}}, fullscreen ? locale.exitFullscreen : locale.fullscreen),
    showToolbar && h('div', {className: 'pg-column-menu'}, h('button', {ref: columnsButton, type: 'button', className: 'pg-columns-button', 'aria-haspopup': 'dialog', 'aria-expanded': columnPanel,
      onClick: () => setColumnPanel(open => !open)}, h(Icon, {name: 'columns'}), locale.columns))),
  canGroup && h('div', {ref: groupBarRef, role: 'group', 'aria-label': locale.groupBy, className: `pg-group-bar${columnDrag ? ' pg-group-bar-ready' : ''}${columnDrag?.group ? ' pg-drop-target' : ''}`, style: {height: groupBarHeight}},
    h(Icon, {name: 'group'}), groupBy.map(id => h('span', {key: id, className: 'pg-chip'}, nameOf(id),
      h('button', {type: 'button', 'aria-label': `${locale.ungroup} ${nameOf(id)}`, title: locale.ungroup, onClick: () => toggleGroupBy(id)}, h(Icon, {name: 'clear'})))),
    (!groupBy.length || columnDrag) && h('span', {className: 'pg-group-hint'}, locale.dropToGroup)),
  h('div', {className: 'pg-grid-body', role: groupBy.length || treeParentId ? 'treegrid' : 'grid', 'aria-label': ariaLabel,
    'aria-rowcount': dataRowTotal + headerRowCount + topCount + bottomCount, 'aria-colcount': displayColumns.length,
    'aria-busy': loading || pasting, 'aria-multiselectable': selectionEnabled ? selectionMode === 'multiple' : undefined},
  groupRuns.map(renderGroupRow),
  h('div', {role: 'row', 'aria-rowindex': groupModel.depth + 1, className: 'sg-header', style: {height: rowHeight}},
    h('div', {style: {position: 'relative', width: layout.width, transform: `translateX(${-scroll.left}px)`}},
      visible.map(item => {
        const column = item.column, rule = sort.find(s => s.id === column.id);
        return h('div', {role: 'columnheader', key: column.id, 'aria-colindex': item.index + 1,
          // Otherwise the resize separator's value becomes part of the announced name.
          'aria-label': column.header ?? column.id, 'data-pg-column': column.internal ? undefined : column.id,
          className: `pg-header-cell${columnDrag?.id === column.id ? ' pg-column-dragging' : ''}${resizing === column.id ? ' pg-resizing' : ''}${columnMenu.open && columnMenu.id === column.id ? ' pg-menu-open' : ''}`,
          onContextMenu: event => {
            if (!enableColumnMenu || column.internal || event.target.closest('input')) return;
            event.preventDefault();
            // The keyboard's menu key reports no usable pointer position.
            openColumnMenu(column.id, event.button === 2 && event.clientX ? {x: event.clientX, y: event.clientY} : event.currentTarget);
          },
          onPointerDown: event => startReorder(event, item),
          'aria-sort': rule ? (rule.direction === 'asc' ? 'ascending' : 'descending') : 'none', style: cellStyle(item, true)},
          item.index === 0 && selectionEnabled && selectionMode === 'multiple' && virtualRowCount === undefined &&
            h(SelectionCheckbox, {className: 'pg-select-all', 'aria-label': locale.selectAll, checked: !!selectionCandidates.length && selectedCandidateCount === selectionCandidates.length,
              mixed: selectedCandidateCount > 0 && selectedCandidateCount < selectionCandidates.length, disabled: !selectionCandidates.length, onChange: selectAll}),
          h('button', {type: 'button', className: item.index === 0 && selectionEnabled && selectionMode === 'multiple' && virtualRowCount === undefined ? 'pg-header-with-selection' : undefined,
            // aria-disabled keeps unsortable headers reachable for resizing.
            'aria-disabled': column.sortable === false || undefined, tabIndex: item.index === headerStop ? 0 : -1,
            'aria-keyshortcuts': [column.resizable !== false && 'Shift+ArrowLeft Shift+ArrowRight', enableColumnMenu && !column.internal && 'Alt+ArrowDown'].filter(Boolean).join(' ') || undefined,
            ref: element => {if (element) headerRefs.current.set(item.index, element); else headerRefs.current.delete(item.index);},
            onFocus: () => {if (headerFocus.col !== item.index) setHeaderFocus({col: item.index});},
            onKeyDown: event => headerKeyDown(event, item),
            onClick: event => {
              if (column.sortable === false || suppressClick.current) return;
              const next = rule?.direction === 'desc' ? null : {id: column.id, direction: rule ? 'desc' : 'asc'};
              const rules = event.shiftKey ? sort.filter(s => s.id !== column.id) : [];
              if (next) rules.push(next);
              updateSort(rules);
            }, 'aria-label': column.hideHeader ? column.header : undefined}, column.hideHeader ? null : h('span', {className: 'pg-header-label'}, column.header ?? column.id),
            canGroup && groupBy.length > 0 && aggregations?.[column.id] && h('small', {className: 'pg-header-summary'}, locale[aggregations[column.id]] ?? aggregations[column.id]),
            column.sortable !== false && h('span', {className: `pg-sort${rule ? ` pg-sort-${rule.direction}` : ''}`}, h(Icon, {name: 'up'}), rule && sort.length > 1 && sort.indexOf(rule) + 1)),
          enableColumnMenu && !column.internal && h('button', {type: 'button', tabIndex: -1, className: 'pg-menu-button', title: locale.columnMenu, 'aria-label': `${locale.columnMenu}: ${column.header ?? column.id}`,
            'aria-haspopup': 'menu', 'aria-expanded': columnMenu.open && columnMenu.id === column.id,
            onClick: event => {if (columnMenu.open && columnMenu.id === column.id) closeColumnMenu(true); else {setHeaderFocus({col: item.index}); openColumnMenu(column.id, event.currentTarget);}}}, h(Icon, {name: 'dots'})),
          column.resizable !== false && h('div', {role: 'separator', tabIndex: -1, className: 'pg-resize',
            'aria-label': `${locale.resize} ${column.header ?? column.id}`, 'aria-orientation': 'vertical',
            'aria-valuemin': column.minWidth ?? 48, 'aria-valuemax': column.maxWidth ?? 2000, 'aria-valuenow': item.width,
            onPointerDown: event => startResize(event, item),
            onKeyDown: event => {if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
              event.preventDefault(); resizeBy(item, event.key === 'ArrowLeft' ? -10 : 10);
            }},
          }));
      }))),
  showColumnFilters && h('div', {role: 'row', 'aria-rowindex': headerRowCount, className: 'pg-filter-row', style: {height: filterHeight}},
    h('div', {style: {position: 'relative', width: layout.width, transform: `translateX(${-scroll.left}px)`}},
      visible.map(item => h('div', {role: 'gridcell', 'aria-colindex': item.index + 1, key: item.column.id, className: 'pg-filter-cell', style: {...cellStyle(item, true), height: filterHeight}},
        h(ColumnFilter, {column: item.column, value: columnFilters[item.column.id], locale,
          onChange: value => {const next = {...columnFilters, [item.column.id]: value}; if (value === '') delete next[item.column.id]; updateFilters(next);}}))))),
  renderPinnedRows('top', pinnedTopRows, firstRow, headerRowCount + 1),
  h('div', {ref: viewport, className: 'sg-viewport', onScroll: syncScroll,
    style: {height: bodyHeight, overflow: 'auto', position: 'relative'}},
    h('div', {role: 'rowgroup', style: {height: physicalHeight, width: Math.max(layout.width, 1), position: 'relative'}}, visibleRows)),
  renderPinnedRows('bottom', pinnedBottomRows, count, headerRowCount + topCount + dataRowTotal + 1)),
  pagination && h('nav', {className: 'pg-pagination', 'aria-label': 'Grid pagination'},
    pageSizeOptions && h('label', null, locale.pageSize, h('select', {'aria-label': locale.pageSize, value: pageSize, onChange: event => updatePageSize(Number(event.target.value))},
      [...new Set([pageSize, ...pageSizeOptions])].map(value => h('option', {key: value, value}, value)))),
    pageSizeOptions && h('button', {type: 'button', disabled: page === 0, onClick: () => changePage(0)}, locale.first),
    h('button', {type: 'button', disabled: page === 0, onClick: () => changePage(page - 1)}, locale.previous),
    h('span', {'aria-live': 'polite'}, `${locale.page} ${page + 1} ${locale.of} ${pageCount}`),
    h('button', {type: 'button', disabled: page >= pageCount - 1, onClick: () => changePage(page + 1)}, locale.next),
    pageSizeOptions && h('button', {type: 'button', disabled: page >= pageCount - 1, onClick: () => changePage(pageCount - 1)}, locale.last)),
  h(ColumnMenu, {open: columnMenu.open, anchor: columnMenu.anchor, token: columnMenu.token, onClose: closeColumnMenu, backLabel: locale.back,
    label: `${locale.columnMenu}: ${nameOf(columnMenu.id)}`, items: columnMenu.open ? menuItems() : EMPTY}),
  showToolbar && h(ColumnPanel, {open: columnPanel, anchor: getColumnsButton, locale, onMove: placeColumn,
    onClose: keepFocus => {setColumnPanel(false); if (keepFocus) columnsButton.current?.focus();},
    columns: columnPanel ? arrangedColumns().map((state, _, all) => ({...state, name: nameOf(state.id), locked: !state.hidden && all.filter(item => !item.hidden).length < 2})) : EMPTY,
    onHide: (id, hidden) => changeColumn(id, {hidden}), onPin: (id, pinned) => changeColumn(id, {pinned}),
    onRestore: () => {const saved = columnState; return () => commitColumns(saved);}},
  h('button', {type: 'button', onClick: showAllColumns}, locale.showAllColumns),
  h('button', {type: 'button', onClick: () => autoSizeColumns()}, locale.autoSize),
  h('button', {type: 'button', onClick: () => setColumnState([])}, locale.resetColumns)),
  columnDrag && h('div', {ref: ghostRef, popover: 'manual', 'aria-hidden': true, className: `pg-drag-ghost${columnDrag.group ? ' pg-ghost-group' : ''}`}, h(Icon, {name: columnDrag.group ? 'group' : 'grip'}), nameOf(columnDrag.id)),
  h('span', {'aria-live': 'polite', className: 'pg-visually-hidden'}, announcement),
  error && h('div', {role: 'alert', className: 'pg-overlay'}, String(error.message ?? error),
    onRetry && h('button', {type: 'button', onClick: onRetry}, locale.retry)),
  !error && loading && !count && h('div', {role: 'status', className: 'pg-overlay'}, locale.loading),
  !error && !loading && !count && h('div', {role: 'status', className: 'pg-overlay'}, locale.noRows));
}

/** Bounded remote row loading; datasource owns caching and request cancellation. */
export function RemoteDataGrid({datasource, totalRowCount, ...props}) {
  const snapshot = useSyncExternalStore(datasource.subscribe, datasource.getSnapshot, datasource.getSnapshot);
  const [loadError, setLoadError] = useState(null);
  const [windowRows, setWindowRows] = useState(null);
  const [estimate, setEstimate] = useState(null);
  const rangeRef = useRef(null), requestRef = useRef(null), sourceRef = useRef(datasource);
  sourceRef.current = datasource;
  const generation = snapshot.generation;
  const loadRange = useCallback(range => {
    if (datasource.getSnapshot().disposed) {setLoadError(new Error('Datasource is disposed')); return;}
    rangeRef.current = range;
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setLoadError(null);
    const current = () => !controller.signal.aborted && sourceRef.current === datasource
      && datasource.getSnapshot().generation === generation;
    datasource.getRows(range.start, range.end, {signal: controller.signal})
      .then(rows => {
        if (!current()) return;
        // Keep the visible result even if a deliberately tiny LRU evicts its blocks.
        setWindowRows({source: datasource, generation, start: range.start, rows});
        if (datasource.getSnapshot().rowCount === undefined && totalRowCount === undefined) {
          setEstimate(previous => ({source: datasource, generation,
            count: Math.max(previous?.source === datasource && previous.generation === generation
              ? previous.count : datasource.blockSize, range.end + datasource.blockSize)}));
        }
      })
      .catch(error => {if (current() && error?.name !== 'AbortError') setLoadError(error);});
  }, [datasource, generation, totalRowCount]);
  useEffect(() => () => requestRef.current?.abort(), [datasource]);
  const rowCount = snapshot.rowCount ?? totalRowCount ??
    (estimate?.source === datasource && estimate.generation === generation ? estimate.count : datasource.blockSize);
  const rowAt = index => {
    if (windowRows?.source === datasource && windowRows.generation === generation
      && index >= windowRows.start && index < windowRows.start + windowRows.rows.length) {
      return windowRows.rows[index - windowRows.start];
    }
    return datasource.peekRow(index);
  };
  return h(DataGrid, {...props, manual: true,
    totalRowCount: snapshot.rowCount ?? totalRowCount,
    virtualRowCount: rowCount, getRowAt: rowAt, onViewportChange: loadRange,
    loading: snapshot.loading > 0, error: snapshot.disposed ? new Error('Datasource is disposed') : loadError ?? snapshot.error,
    onRetry: () => {if (rangeRef.current) loadRange(rangeRef.current);},
  });
}

const pivotId = row => row.id;
/** Converts the pure pivot result into ordinary virtualized grid rows. */
export function PivotGrid({rows, columns, rowGroupBy = EMPTY, pivotBy, values, ...props}) {
  const pivot = useMemo(() => pivotRows(rows, columns, {rowGroupBy, pivotBy, values}),
    [rows, columns, rowGroupBy, pivotBy, values]);
  const pivotColumns = useMemo(() => [
    ...rowGroupBy.map(id => ({id, header: columns.find(c => c.id === id)?.header ?? id,
      valueGetter: row => row.groupValues[id]})),
    ...pivot.columns.map(column => ({id: column.id,
      header: [...column.pivotValues.map(value => String(value ?? '(empty)')), column.valueColumnId, column.aggregation].join(' / '),
      valueGetter: row => row.values[column.id]})),
  ], [pivot, columns, rowGroupBy]);
  return h(DataGrid, {...props, rows: pivot.rows, columns: pivotColumns, getRowId: pivotId});
}
