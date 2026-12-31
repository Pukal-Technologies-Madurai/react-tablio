'use client';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {assertUniqueRowIds} from '../core/row-ids.js';
import {valueOf} from '../core/columns.js';
import {toCsv} from '../core/csv.js';
import {resolvedColumnState, validateColumnState, withoutDefaultWidths} from '../core/grid-state.js';
import {flattenGroups, groupRows} from '../core/grouping.js';
import {pageWindow} from '../core/pagination.js';
import {buildRowModel} from '../core/sorting.js';
import {buildTree, flattenTree} from '../core/tree.js';
import {scrollGeometry, visibleRange} from '../core/window.js';
import {useControlled} from '../hooks/useControlled.js';
import {useRowModel} from '../hooks/useRowModel.js';
import {useSelection} from '../hooks/useSelection.js';
import {useSorting} from '../hooks/useSorting.js';
import {arrangeColumns, fitColumns, screenX} from '../column-layout.js';
import {compileColumnGroups, headerGroupRows, resolveColumnGroups} from '../header-groups.js';
import {defaultLocale, fillTemplate, formatNumber} from '../locale.js';
import {slide, useBrowserLayoutEffect} from '../motion.js';
import {showOnTop} from '../popup.js';
import {createSizedLayout, createSparseLayout} from '../row-layout.js';
import {rangeBox} from '../selection.js';
import {createCellChanges} from './cell-changes.js';
import {createColumnMoves} from './column-moves.js';
import {createKeyboard} from './keyboard.js';
import {createRowMoves} from './row-moves.js';
import {createSavedState} from './saved-state.js';
import {EMPTY, EMPTY_OBJECT, EMPTY_SET, canEdit, clamp} from './shared.js';
import {usePluginEffects, usePluginProps} from './usePlugins.js';

const selectable = () => true;
const API_METHODS = ['scrollToRow', 'setColumnState', 'autoSizeColumns', 'getState', 'restoreState', 'getDisplayedRowCount', 'getColumnState', 'getExportData', 'exportCsv', 'copySelection'];

/**
 * State, row model, layout and behavior of one DataGrid. Returns a `grid` object that is new on every render;
 * the components read it, and the factories in this folder add their functions to it.
 */
const EMPTY_MAP = new Map();
export function useGrid(props) {
  const {
    rows = EMPTY, getRowId, height = 480, rowHeight: requestedRowHeight, overscan = 5,
    query: controlledQuery, onQueryChange, filters, filterExpression, sort: controlledSort, onSortChange,
    selectedIds: controlledSelected, onSelectionChange, enableRowSelection = false, isRowSelectable = selectable, selectionMode = 'multiple', selectAllMode = 'filtered',
    onCellEdit, manual = false, totalRowCount,
    columnState: controlledColumns, onColumnStateChange, showToolbar = false,
    pagination = false, pageSize: controlledPageSize, page: controlledPage, onPageChange, onPageSizeChange, pageSizeOptions,
    groupBy: controlledGroupBy, onGroupByChange, treeParentId, aggregations: controlledAggregations, onAggregationsChange, enableGrouping = false, expandedGroupIds: controlledExpanded,
    onExpandedGroupIdsChange, cellSelection = false, onCellRangeChange, apiRef,
    virtualRowCount, getRowAt, getEntryAt, onViewportChange, showQuickFilter = false, showColumnFilters = false, columnFilters: controlledFilters, onColumnFiltersChange,
    showRowNumbers = false, renderRowActions, density: controlledDensity, onDensityChange, showDensitySelector = false, enableFullscreen = false,
    locale: language, localeText = EMPTY_OBJECT, direction = language?.direction, tabNavigation = 'cells', renderToolbar, initialState,
    getRowHeight, renderDetailPanel, detailRowHeight = 180, expandedDetailIds: controlledDetails, onExpandedDetailIdsChange,
    pinnedTopRows = EMPTY, pinnedBottomRows = EMPTY,
    columnGroups = EMPTY, openColumnGroupIds: controlledOpenGroups, onOpenColumnGroupIdsChange,
    enableFillHandle = false, onRowReorder, fillWidth = true, enableColumnMenu = true,
  } = props;
  const {plugins, columns, editors, getCellFormat} = usePluginProps(props.plugins, props.columns, props.editors, props.getCellFormat);
  const locale = useMemo(() => ({...defaultLocale, ...language?.grid, ...localeText}), [language, localeText]);

  // State the application may own.
  const [density, setDensity] = useControlled(controlledDensity, initialState?.density ?? 'comfortable', onDensityChange);
  const rowHeight = requestedRowHeight ?? ({compact: 28, comfortable: 36, spacious: 48}[density] ?? 36);
  const [pageSize, setPageSize] = useControlled(controlledPageSize, initialState?.pageSize ?? 100, onPageSizeChange);
  const [requestedPage, setPage] = useControlled(controlledPage, initialState?.page ?? 0, onPageChange);
  const [ownGroupBy, setGroupBy] = useControlled(controlledGroupBy, initialState?.groupBy ?? EMPTY, onGroupByChange);
  const [ownAggregations, setAggregations] = useControlled(controlledAggregations, initialState?.aggregations ?? EMPTY_OBJECT, onAggregationsChange);
  // Grouping by the user needs every row on the client, and a tree already defines its own hierarchy.
  const canGroup = enableGrouping && !treeParentId && virtualRowCount === undefined;
  const groupBy = controlledGroupBy ?? (canGroup ? ownGroupBy : EMPTY);
  const aggregations = controlledAggregations ?? (canGroup ? ownAggregations : undefined);
  const [query, setQuery] = useControlled(controlledQuery, initialState?.query ?? '', onQueryChange);
  const [columnFilters, setFilters] = useControlled(controlledFilters, initialState?.columnFilters ?? EMPTY_OBJECT, onColumnFiltersChange);
  const [expandedDetails, setDetailIds] = useControlled(controlledDetails, () => new Set(initialState?.expandedDetailIds ?? []), onExpandedDetailIdsChange);
  const [expanded, setExpandedIds] = useControlled(controlledExpanded, () => new Set(initialState?.expandedRowIds ?? []), onExpandedGroupIdsChange);
  const [columnState, commitColumns] = useControlled(controlledColumns, () => withoutDefaultWidths(validateColumnState(initialState?.columns ?? EMPTY, columns), columns), onColumnStateChange);
  const {sort, setSort, toggleSort, clearSort} = useSorting({sort: controlledSort, onSortChange, initialSort: initialState?.sort});
  const selectionEnabled = enableRowSelection || !!onSelectionChange;

  if (!Number.isFinite(height) || height < 100 || !Number.isFinite(rowHeight) || rowHeight < 20) {
    throw new RangeError('height must be >= 100 and rowHeight must be >= 20');
  }
  if (direction !== undefined && direction !== 'ltr' && direction !== 'rtl') throw new RangeError('direction must be ltr or rtl');
  if (typeof getRowId !== 'function') throw new TypeError('getRowId is required');
  if (!Number.isFinite(overscan) || overscan < 0) throw new RangeError('overscan must be finite and nonnegative');
  if (pageSizeOptions?.some(value => !Number.isInteger(value) || value < 1)) throw new RangeError('Page sizes must be positive integers');
  if (renderDetailPanel && getEntryAt) throw new Error('Detail panels are not available in remote trees and groups');
  if (renderDetailPanel && virtualRowCount !== undefined && getRowHeight) throw new Error('Detail panels of remote rows require a fixed row height');
  if (!Number.isFinite(detailRowHeight) || detailRowHeight < 20) throw new RangeError('detailRowHeight must be at least 20');
  if (!Number.isInteger(pageSize) || pageSize < 1) throw new RangeError('pageSize must be a positive integer');
  if (virtualRowCount !== undefined && (!Number.isSafeInteger(virtualRowCount) || virtualRowCount < 0)) {
    throw new RangeError('virtualRowCount must be a nonnegative safe integer');
  }
  if (virtualRowCount !== undefined && (pagination || groupBy.length || treeParentId)) {
    throw new Error('Remote virtual rows require server-side pagination/grouping');
  }

  // State that only this grid instance needs.
  const [fullscreen, setFullscreen] = useState(false), [fullscreenHeight, setFullscreenHeight] = useState(height);
  const [measuredToolbarHeight, setToolbarHeight] = useState(48);
  const [scroll, setScroll] = useState({top: 0, physicalTop: 0, left: 0, width: 800, measured: false, rtl: false});
  // Without a direction the grid follows the page, which is only known once it is mounted.
  // Inside the grid every horizontal position counts from the start edge: the left one, or the right one in RTL.
  const rtl = direction ? direction === 'rtl' : scroll.rtl, sign = rtl ? -1 : 1;
  const [focus, setFocus] = useState({row: 0, col: 0}), [headerFocus, setHeaderFocus] = useState({col: 0});
  const [range, setRange] = useState(null), [editing, setEditing] = useState(null), [pasting, setPasting] = useState(false);
  const [fillPreview, setFillPreview] = useState(null), [rowDrop, setRowDrop] = useState(null), [announcement, setAnnouncement] = useState('');
  /** {id, index} while a header is dragged; index is its place among the other columns of its pinned section. */
  const [columnDrag, setColumnDrag] = useState(null), [resizing, setResizing] = useState(null);
  const [columnMenu, setColumnMenu] = useState({open: false, token: 0}), [columnPanel, setColumnPanel] = useState(false);
  const gridRef = useRef(null), toolbarRef = useRef(null), viewport = useRef(null), ghostRef = useRef(null), groupBarRef = useRef(null), columnsButton = useRef(null);
  const getColumnsButton = useCallback(() => columnsButton.current, []);
  const cellRefs = useRef(new Map()), headerRefs = useRef(new Map());
  const pendingFocus = useRef(false), pendingHeader = useRef(false), returnFocus = useRef(null), suppressClick = useRef(false);
  const validationPending = useRef(false), pasteRequest = useRef(null), dragCleanup = useRef(null);
  const previousCount = useRef(0), rangeRows = useRef(null), painted = useRef(null), ghostPoint = useRef(null), latest = useRef(null);

  // Columns.
  const groupModel = useMemo(() => compileColumnGroups(columnGroups, columns), [columnGroups, columns]);
  const [openGroups, setOpenGroups] = useControlled(controlledOpenGroups, () => new Set(initialState?.openColumnGroups ??
    [...groupModel.byId.values()].filter(group => group.openByDefault).map(group => group.id)), onOpenColumnGroupIdsChange);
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
  const firstDataIndex = displayColumns.findIndex(column => !column.internal);

  // Rows: filter and sort, then nest, page and add detail panels.
  const model = useRowModel({rows, columns, sort, query, filters, filterExpression, columnFilters, manual});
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
      return treeRows === rows ? tree : buildTree(treeRows, {getRowId, getParentId: treeParentId});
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
  const paging = pageWindow(sourceCount, requestedPage, pageSize), {page, pageCount} = paging;
  const pageOffset = pagination ? paging.start : 0;
  const dataCount = pagination ? Math.max(0, paging.end - paging.start) : sourceCount;
  const baseEntryAt = index => {
    const sourceIndex = index + pageOffset;
    if (nodes) return nodes[sourceIndex];
    if (getEntryAt) return getEntryAt(sourceIndex) ?? {type: 'loading', id: `loading:${sourceIndex}`, depth: 0};
    const row = getRowAt ? getRowAt(sourceIndex) : model[sourceIndex];
    return row === undefined ? {type: 'loading', id: `loading:${sourceIndex}`, depth: 0}
      : {type: 'row', row, id: getRowId(row), depth: 0};
  };
  const remote = virtualRowCount !== undefined;
  // Remote rows have no list to search, so the place of an open row is noted when the row is on the screen.
  const [detailPlaces, setDetailPlaces] = useState(EMPTY_MAP); // row ID → row index
  const remoteDetails = useMemo(() => {
    if (!remote || !renderDetailPanel) return null;
    const ids = new Map([...detailPlaces].filter(([id, index]) => expandedDetails.has(id) && index < dataCount).map(([id, index]) => [index, id]));
    return ids.size ? {ids, layout: createSparseLayout(dataCount, [...ids.keys()].sort((a, b) => a - b), rowHeight, detailRowHeight)} : null;
  }, [remote, !renderDetailPanel, detailPlaces, expandedDetails, dataCount, rowHeight, detailRowHeight]);
  const remoteEntryAt = index => {
    const dataIndex = remoteDetails.layout.dataIndex(index), entry = {...baseEntryAt(dataIndex), dataIndex};
    if (!remoteDetails.layout.isDetail(index)) return entry;
    const id = remoteDetails.ids.get(dataIndex);
    return entry.type === 'row' && entry.id === id ? {...entry, type: 'detail'} : {type: 'loading', id: `detail:${id}`, dataIndex, depth: 0};
  };
  const detailEntries = useMemo(() => {
    if (!renderDetailPanel || !expandedDetails.size || remote) return null;
    const result = [];
    for (let index = 0; index < dataCount; index++) {
      const entry = baseEntryAt(index);
      result.push({...entry, dataIndex: index + pageOffset});
      if (entry.type === 'row' && expandedDetails.has(entry.id)) result.push({type: 'detail', id: entry.id, row: entry.row, dataIndex: index + pageOffset});
    }
    return result;
  }, [renderDetailPanel, expandedDetails, dataCount, pageOffset, nodes, model, getRowId, remote]);
  const count = detailEntries?.length ?? dataCount + (remoteDetails?.ids.size ?? 0);
  // Pinned rows extend the row index space: negatives above the body, count and up below it.
  const topCount = pinnedTopRows.length, bottomCount = pinnedBottomRows.length;
  const firstRow = 0 - topCount, lastRow = Math.max(firstRow, count + bottomCount - 1);
  const isBodyRow = index => index >= 0 && index < count;
  const pinnedEntry = (section, row) => row === undefined ? undefined
    : {type: 'pinned', section, row, rowId: getRowId(row), id: `${section}:${getRowId(row)}`, depth: 0};
  const entryAt = index => index < 0 ? pinnedEntry('top', pinnedTopRows[index + topCount])
    : index >= count ? pinnedEntry('bottom', pinnedBottomRows[index - count])
    : detailEntries ? detailEntries[index] : remoteDetails ? remoteEntryAt(index) : baseEntryAt(index);

  // Geometry.
  // Variable heights (detail panels or getRowHeight) need a prefix layout; fixed rows stay O(1).
  const detailLayout = useMemo(() => {
    if (remoteDetails) return remoteDetails.layout;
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
  }, [remoteDetails, detailEntries, getRowHeight, count, rowHeight, detailRowHeight, nodes, model, getRowAt, pageOffset, getRowId]);
  const rowOffset = index => detailLayout ? detailLayout.offset(index) : index * rowHeight;
  const rowSize = index => detailLayout && index >= 0 && index < count ? detailLayout.height(index) : rowHeight;
  const footers = plugins.filter(plugin => plugin.renderFooter);
  const footerHeight = (pagination ? 40 : 0) + footers.reduce((sum, plugin) => sum + (plugin.footerHeight ?? 36), 0);
  const hasToolbar = showToolbar || showQuickFilter || showDensitySelector || enableFullscreen || renderToolbar || plugins.some(plugin => plugin.renderToolbar);
  const toolbarHeight = hasToolbar ? measuredToolbarHeight : 0;
  const filterHeight = showColumnFilters ? 40 : 0;
  const groupBarHeight = canGroup ? 44 : 0;
  const headerRowCount = groupModel.depth + (showColumnFilters ? 2 : 1);
  // Two extra pixels hold the divider between a pinned section and the body.
  const pinnedHeight = size => size ? size * rowHeight + 2 : 0;
  const effectiveHeight = fullscreen ? fullscreenHeight : height;
  const bodyHeight = Math.max(1, effectiveHeight - rowHeight * (groupModel.depth + 1) - footerHeight - toolbarHeight - groupBarHeight - filterHeight
    - pinnedHeight(topCount) - pinnedHeight(bottomCount));
  const {physicalHeight, scrollScale} = scrollGeometry(count, rowHeight, bodyHeight, detailLayout);
  const {start, end} = visibleRange(count, scroll.top, bodyHeight, rowHeight, overscan, detailLayout);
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
  const cellStyle = (item, header = false, size = rowHeight) => ({
    position: 'absolute', width: item.width, height: size, [rtl ? 'right' : 'left']: screenX(item, scroll) + scroll.left,
    zIndex: item.column.pinned ? 2 : 0,
    ...(item.column.pinned && {backgroundColor: header ? 'var(--pg-header)' : 'var(--pg-background)'}),
  });

  // Measurement and focus.
  const syncScroll = useCallback(() => {
    const el = viewport.current;
    if (el) setScroll({measured: true, width: el.clientWidth, physicalTop: el.scrollTop,
      // Browsers count scrollLeft down from zero in RTL.
      top: el.scrollTop * scrollScale, left: Math.abs(el.scrollLeft), rtl: window.getComputedStyle(el).direction === 'rtl'});
  }, [scrollScale, direction]);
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
  }, [!hasToolbar]);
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
  const firstLoaded = remoteDetails ? remoteDetails.layout.dataIndex(start) : start + pageOffset;
  const lastLoaded = !remoteDetails ? end + pageOffset : end > start ? remoteDetails.layout.dataIndex(end - 1) + 1 : firstLoaded;
  useEffect(() => {onViewportChange?.({start: firstLoaded, end: lastLoaded});}, [firstLoaded, lastLoaded, onViewportChange]);
  useBrowserLayoutEffect(() => {
    if (!remote || !renderDetailPanel || !(expandedDetails.size || detailPlaces.size)) return;
    const next = new Map(detailPlaces), seen = new Set();
    let changed = false;
    for (const {entry, index: position} of bodyRows) {
      if (entry.type !== 'row' || seen.has(entry.id)) continue;
      seen.add(entry.id);
      const dataIndex = entry.dataIndex ?? position;
      // Another row took this place, for example after the server sorted again.
      for (const [id, index] of next) if (index === dataIndex && id !== entry.id) {next.delete(id); changed = true;}
      if (expandedDetails.has(entry.id) && next.get(entry.id) !== dataIndex) {next.set(entry.id, dataIndex); changed = true;}
    }
    for (const id of next.keys()) if (!expandedDetails.has(id)) {next.delete(id); changed = true;}
    if (changed) setDetailPlaces(next);
  });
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
    // Live updates replace the rows all the time. The selection and an open editor survive while their cells are still there.
    if (range && (rangeRows.current?.columns !== displayColumns || rangeRows.current.key !== rangeKey(range))) setRange(null);
    if (editing) {
      let index = remote ? start : 0;
      const last = remote ? end : count, found = entry => entry?.type === 'row' && entry.id === editing.id;
      while (index < last && !found(entryAt(index))) index++;
      if (index >= last || !displayColumns.some(column => column.id === editing.columnId)) setEditing(null);
    }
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
  const revealColumn = index => {
    const el = viewport.current, item = layout.items[index];
    if (!item || item.column.pinned) return;
    const left = Math.abs(el.scrollLeft);
    if (item.left < left + layout.pinnedLeft) el.scrollLeft = sign * Math.max(0, item.left - layout.pinnedLeft);
    else if (item.left + item.width > left + el.clientWidth - layout.pinnedRight) {
      el.scrollLeft = sign * (item.left + item.width - el.clientWidth + layout.pinnedRight);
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
    else if (cellSelection) selectRange({anchor: extend && isBodyRow(focus.row) ? (range?.anchor ?? focus) : next, focus: next});
    const el = viewport.current;
    if (isBodyRow(next.row)) {
      const top = rowOffset(next.row), logicalTop = el.scrollTop * scrollScale;
      if (top < logicalTop) el.scrollTop = top / scrollScale;
      else if (top + rowSize(next.row) > logicalTop + bodyHeight) el.scrollTop = (top + rowSize(next.row) - bodyHeight) / scrollScale;
    }
    revealColumn(next.col);
    syncScroll();
  };
  const rangeKey = box => box && [box.anchor, box.focus].map(cell => `${typeof entryAt(cell.row)?.id}:${entryAt(cell.row)?.id}`).join('\n');
  const selectRange = next => {setRange(next); rangeRows.current = {key: rangeKey(next), columns: displayColumns}; onCellRangeChange?.(next);};

  // Selection.
  const candidateIds = useMemo(() => {
    if (!selectionEnabled || virtualRowCount !== undefined) return EMPTY;
    const source = selectAllMode === 'all' ? rows : selectAllMode === 'page'
      ? Array.from({length: dataCount}, (_, index) => baseEntryAt(index)).filter(entry => entry.type === 'row').map(entry => entry.row) : model;
    return source.filter(isRowSelectable).map(getRowId);
  }, [selectionEnabled, virtualRowCount, selectAllMode, rows, model, nodes, page, count, isRowSelectable, getRowId]);
  const selection = useSelection({selectedIds: controlledSelected, onSelectionChange, initialSelectedIds: initialState?.selectedIds, selectionMode, candidateIds});
  const {selectedIds, setSelectedIds} = selection;
  const selectRow = entry => {if (entry.type === 'row' && isRowSelectable(entry.row)) selection.toggleRow(entry.id);};

  // Changes that involve more than one piece of state.
  const updateQuery = next => {setQuery(next); setPage(0);};
  const updateFilters = next => {setFilters(next); setPage(0);};
  const updateFilter = (id, value) => {const next = {...columnFilters, [id]: value}; if (value === '') delete next[id]; updateFilters(next);};
  const updatePageSize = next => {setPageSize(next); setPage(0);};
  const updateGroupBy = next => {setGroupBy(next); setPage(0);};
  const toggleGroupBy = id => updateGroupBy(groupBy.includes(id) ? groupBy.filter(item => item !== id) : [...groupBy, id]);
  const changePage = next => {
    setPage(clamp(next, 0, pageCount - 1));
    viewport.current.scrollTop = 0;
    syncScroll();
  };
  const changeColumns = patches => {
    const existing = new Map(columnState.map(item => [item.id, item]));
    commitColumns([...columnState.filter(item => !(item.id in patches)),
      ...Object.entries(patches).map(([id, patch]) => ({id, ...existing.get(id), ...patch}))]);
  };
  const showAllColumns = () => changeColumns(Object.fromEntries(columns.map(column => [column.id, {hidden: false}])));
  const nameOf = id => {const column = columns.find(item => item.id === id); return column?.header ?? id;};
  const hierarchical = !!(groupBy.length || treeParentId || getEntryAt);
  const isExpandable = entry => entry.type === 'group' || !!entry.treeChildren;
  const isExpanded = entry => openIds === 'all' || openIds.has(entry.id);
  const expandedList = () => expanded !== 'all' ? [...expanded]
    : treeParentId ? [...branchIds] : nodes.filter(node => node.type === 'group').map(node => node.id);
  const toggled = (ids, id) => {const next = new Set(ids); if (next.has(id)) next.delete(id); else next.add(id); return next;};
  const toggleGroup = id => {
    if (searching) setSearchClosed({token: searchToken, ids: toggled(searchClosed.token === searchToken ? searchClosed.ids : [], id)});
    else setExpandedIds(toggled(expandedList(), id));
  };
  const beginEdit = (entry, column) => {
    // Replacing an editor that is still validating would silently discard its value.
    if (validationPending.current) return;
    if (entry.type === 'row' && canEdit(column, entry.row) && onCellEdit) setEditing({id: entry.id, columnId: column.id});
  };
  const setColumnState = next => commitColumns(validateColumnState(next, columns));
  const autoSizeColumns = (ids = columns.map(column => column.id), sampleSize = 100) => {
    if (!Number.isInteger(sampleSize) || sampleSize < 1 || sampleSize > 1000) throw new RangeError('Auto-size sample must be 1–1000');
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    if (ctx) ctx.font = getComputedStyle(gridRef.current).font || '14px sans-serif';
    const measure = value => ctx ? ctx.measureText(String(value ?? '')).width : String(value ?? '').length * 8;
    setColumnState(resolvedColumnState(columns, columnState).map(state => {
      if (!ids.includes(state.id)) return state;
      const column = columns.find(item => item.id === state.id);
      let width = measure(column.header ?? column.id) + 48;
      for (const row of [...pinnedTopRows, ...pinnedBottomRows, ...model.slice(0, sampleSize)]) width = Math.max(width, measure(valueOf(row, column)) + 32);
      return {...state, width: clamp(Math.ceil(width), column.minWidth ?? 48, column.maxWidth ?? 2000)};
    }));
  };
  const openColumnMenu = (id, anchor) => setColumnMenu(({token}) => ({open: true, token: token + 1, id, anchor}));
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
  const moveGhost = () => {
    if (ghostRef.current) ghostRef.current.style.transform = `translate(${ghostPoint.current.x + 12}px, ${ghostPoint.current.y + 10}px)`;
  };
  useBrowserLayoutEffect(() => {if (columnDrag) {showOnTop(ghostRef.current); moveGhost();}}, [!columnDrag]);

  // Keep one reachable cell when the focused row or column is scrolled out of the DOM.
  const activeRow = clamp(focus.row, firstRow, lastRow);
  let tabRow = activeRow;
  if (isBodyRow(activeRow) && (activeRow < start || activeRow >= end)) {
    tabRow = Math.min(end - 1, start + (start ? Math.floor(overscan) : 0));
    if (entryAt(tabRow)?.type === 'detail') tabRow--;
  }
  const inView = col => visible.some(item => item.index === col) ? col : visible[0]?.index;
  const tabCol = inView(Math.min(focus.col, layout.items.length - 1)), headerStop = inView(headerFocus.col);

  // The mounted body rows, with their place in the scrolled area.
  const bodyAriaOffset = headerRowCount + topCount + pageOffset + 1, bodyRows = [];
  for (let index = start; index < end; index++) {
    const entry = entryAt(index);
    if (entry) bodyRows.push({key: `${entry.type}:${entry.id}`, entry, index, top: rowOffset(index) - scroll.top + scroll.physicalTop, ariaRowIndex: index + bodyAriaOffset});
  }
  const motionKey = useMemo(() => view.ordered.map(item => `${item.column.id}:${item.column.pinned ?? ''}`).join('\n'), [view]);
  // Screen readers differ in whether they notice a changed aria-sort, so the result is also announced.
  const announcedSort = useRef(null), sortText = sort.map(rule => `${nameOf(rule.id)} ${rule.direction === 'asc' ? locale.sortedAscending : locale.sortedDescending}`).join(', ');
  useEffect(() => {
    if (announcedSort.current !== null && announcedSort.current !== sortText) setAnnouncement(sortText || locale.sortCleared);
    announcedSort.current = sortText;
  }, [sortText]);
  const toggleDetails = id => {
    setAnnouncement(expandedDetails.has(id) ? locale.detailsClosed : locale.detailsOpened);
    setDetailIds(toggled(expandedDetails, id));
  };
  const sortKey = `${sort.map(rule => `${rule.id}:${rule.direction}`)}|${groupBy}`;
  useBrowserLayoutEffect(() => {
    const now = {view, motionKey, sortKey, openIds, count, bodyRows, top: scroll.physicalTop, measured: scroll.measured}, before = painted.current;
    painted.current = now;
    if (!before?.measured || !scroll.measured) return;
    const moves = [];
    if (before.motionKey !== motionKey) {
      const from = new Map(before.view.items.map(item => [item.column.id, screenX(item, scroll)]));
      const steps = view.items.map(item => {const x = from.get(item.column.id); return x === undefined ? {fade: true} : {dx: sign * (x - screenX(item, scroll))};});
      for (const element of gridRef.current.querySelectorAll('[aria-colindex]:not(.pg-header-group)')) moves.push({element, ...steps[element.getAttribute('aria-colindex') - 1]});
    } else if (before.top === scroll.physicalTop && (before.sortKey !== sortKey || (hierarchical && before.openIds !== openIds && before.count !== count))) {
      const from = new Map(before.bodyRows.map(row => [row.key, row.top]));
      const steps = new Map(bodyRows.map(row => [String(row.index), from.has(row.key) ? {dy: from.get(row.key) - row.top} : {fade: true}]));
      for (const element of viewport.current.querySelectorAll('[data-pg-row]')) moves.push({element, ...steps.get(element.dataset.pgRow)});
    }
    if (moves.length) slide(moves);
  });

  const grid = {
    ...props, rows, columns, plugins, footers, editors, getCellFormat, locale, direction, rtl, tabNavigation,
    formatNumber: value => formatNumber(value, language?.code), fillTemplate: (template, values) => fillTemplate(template, values, language?.code),
    /** Distance of a pointer from the start edge of the scrolled area. */
    inlineX: clientX => {const box = viewport.current.getBoundingClientRect(); return rtl ? box.right - clientX : clientX - box.left;}, height, rowHeight, isRowSelectable, selectionMode, cellSelection, pagination, virtualRowCount,
    showToolbar, showQuickFilter, showColumnFilters, showDensitySelector, enableFullscreen, enableFillHandle, enableColumnMenu, pinnedTopRows, pinnedBottomRows, detailRowHeight,
    density, setDensity, pageSize, updatePageSize, page, pageCount, setPage, changePage, sort, setSort, toggleSort, clearSort, query, updateQuery,
    columnFilters, updateFilters, updateFilter, groupBy, canGroup, updateGroupBy, toggleGroupBy, aggregations, setAggregations,
    selection, candidateCount: candidateIds.length, selectionEnabled, selectedIds, setSelectedIds, selectRow, expandedDetails, setDetailIds, toggleDetails,
    columnState, commitColumns, changeColumns, changeColumn: (id, patch) => changeColumns({[id]: patch}), setColumnState, showAllColumns, autoSizeColumns, nameOf,
    groupModel, groupRuns, openGroups, setOpenGroups, toggleColumnGroup: id => setOpenGroups(toggled(openGroups, id)), expandableGroups,
    displayColumns, firstDataIndex, layout, view, visible, cellStyle, model, sourceCount, count, pageOffset, topCount, bottomCount, firstRow, lastRow, isBodyRow, pinnedEntry, entryAt, bodyRows,
    dataRowTotal: (totalRowCount ?? sourceCount) + (count - dataCount), headerRowCount,
    hierarchical, isExpandable, isExpanded, expandedList, setExpandedIds, toggleGroup,
    detailLayout, rowOffset, rowSize, effectiveHeight, bodyHeight, physicalHeight, filterHeight, groupBarHeight, pinnedHeight, hasToolbar,
    scroll, syncScroll, focus, setFocus, moveFocus, headerFocus, setHeaderFocus, focusHeader, tabRow, tabCol, headerStop,
    range, selectedBox: range && rangeBox(range), setRange, selectRange, editing, setEditing, beginEdit, pasting, setPasting, fillPreview, setFillPreview, rowDrop, setRowDrop, canReorderRows,
    announcement, setAnnouncement, columnDrag, setColumnDrag, resizing, setResizing, columnMenu, openColumnMenu, closeColumnMenu, columnPanel, setColumnPanel,
    fullscreen, setFullscreen, setFullscreenHeight, moveGhost, ghostPoint, latest,
    gridRef, toolbarRef, viewport, ghostRef, groupBarRef, columnsButton, getColumnsButton, cellRefs, headerRefs, pendingFocus, suppressClick, validationPending, pasteRequest, dragCleanup,
  };
  // Plugins keep one api object; each call reaches the current render through `latest`.
  grid.api = useMemo(() => Object.fromEntries(API_METHODS.map(name => [name, (...args) => latest.current.apiMethods[name](...args)])), []);
  Object.assign(grid, createCellChanges(grid), createRowMoves(grid), createColumnMoves(grid), createSavedState(grid));
  Object.assign(grid, createKeyboard(grid));
  const getExportData = ({selectedOnly = false} = {}) => {
    if (virtualRowCount !== undefined) throw new Error('Export remote rows through your datasource or server');
    return {rows: selectedOnly ? model.filter(row => selectedIds.has(getRowId(row))) : model, columns: displayColumns.filter(column => !column.internal)};
  };
  grid.apiMethods = {
    scrollToRow: index => moveFocus(Number.isFinite(index) ? clamp(index, 0, Math.max(0, count - 1)) : index, focus.col),
    setColumnState, autoSizeColumns, getState: grid.getState, restoreState: grid.restoreState,
    getDisplayedRowCount: () => count,
    getColumnState: () => resolvedColumnState(columns, columnState),
    getExportData,
    exportCsv: options => {
      const data = getExportData(options);
      return toCsv(data.rows, data.columns, options);
    },
    copySelection: grid.copySelection,
  };
  latest.current = grid;
  useEffect(() => {
    if (!apiRef) return;
    apiRef.current = grid.apiMethods;
    return () => {apiRef.current = null;};
  });
  const signature = useMemo(() => ({}), [columnState, sort, query, columnFilters, page, pageSize, density, selectedIds, openGroups, groupBy, aggregations, expanded, expandedDetails]);
  usePluginEffects(plugins, grid.api, signature);
  return grid;
}
