import {checkRowId, tupleKey} from '../core/columns.js';
import {createBlockDatasource} from './block-source.js';
import {createRowChanges} from './row-changes.js';
import {abortError, callListeners, copyQuery, integer} from './shared.js';

/** At most `limit` loads run at once, however many levels ask. A cancelled load gives up its place in the queue. */
function createGate(limit) {
  let running = 0;
  const waiting = [];
  const release = () => { running--; waiting.shift()?.(); };
  return (task, signal) => new Promise((resolve, reject) => {
    const start = () => { running++; Promise.resolve().then(task).then(resolve, reject).finally(release); };
    if (running < limit) { start(); return; }
    const begin = () => { signal.removeEventListener('abort', cancel); start(); };
    const cancel = () => { waiting.splice(waiting.indexOf(begin), 1); reject(abortError()); };
    signal.addEventListener('abort', cancel, {once: true});
    waiting.push(begin);
  });
}

/**
 * Rows in nested levels, where opening a row asks the server for the rows below it. Each level is a block cache of
 * its own, so a level may hold millions of rows. The grid sees one flat list of the open levels.
 * `nodeId`, `isExpandable` and `describe` turn what a level holds into grid entries.
 */
function createLevels({loadLevel, nodeId, isExpandable, describe, childOf, getRowVersion, query = {}, expandedIds = [],
  blockSize = 100, maxBlocks = 10, maxConcurrent = 4, maxLevels = 50, maxAge = Infinity}) {
  integer(maxLevels, 'maxLevels');
  integer(maxConcurrent, 'maxConcurrent');
  const changes = createRowChanges({getRowId: nodeId, getRowVersion});
  const gate = createGate(maxConcurrent), listeners = new Set();
  let currentQuery = copyQuery(query), expanded = new Set(expandedIds), levels = new Map(), root;
  let generation = 0, refreshes = 0, version = 0, disposed = false, viewport = null, held = 0, changed = false, ensuring = false, visible = [], snapshot;

  const assertOpen = () => { if (disposed) throw new Error('Datasource is disposed'); };
  const createLevel = (id, context, depth) => {
    const level = {id, depth, context, opens: new Map(), failed: new Map(), order: [], total: 1};
    level.source = createBlockDatasource({blockSize, maxBlocks, maxConcurrent, maxAge, load: ({startRow, endRow, signal}) => gate(async () => {
      const result = await loadLevel({...context, level: depth, startRow, endRow, query: copyQuery(currentQuery), signal});
      if (result?.rowCount === undefined) throw new TypeError('Every level must declare its rowCount');
      return result;
    }, signal)}, {changes, onBlock: block => locate(level, block), onError: (block, error) => level.failed.set(block, error)});
    level.source.subscribe(notify);
    levels.set(id, level);
    return level;
  };
  /** Remembers where the open rows of a new block are, because their children are shown right below them. */
  const locate = (level, block) => {
    for (const [id, open] of level.opens) if (open.index >= block.startRow && open.index < block.startRow + blockSize) level.opens.delete(id);
    block.rows.forEach((node, offset) => {
      const id = nodeId(node);
      if (expanded.has(id) && isExpandable(node, level)) level.opens.set(id, {index: block.startRow + offset, node});
    });
  };
  /** Counts the visible rows of a level and everything open below it. Levels not reached here are closed. */
  const measure = (level, reached) => {
    reached.add(level.id);
    const {rowCount} = level.source.getSnapshot();
    level.order = [];
    // Until the first answer arrives, one loading row stands in for the level.
    level.total = rowCount ?? 1;
    if (rowCount === undefined) return;
    for (const [id, {index, node}] of level.opens) {
      if (index >= rowCount) { level.opens.delete(id); continue; }
      // The same ID in two places would otherwise nest a level inside itself.
      if (reached.has(id)) continue;
      const child = levels.get(id) ?? createLevel(id, childOf(node, level), level.depth + 1);
      measure(child, reached);
      level.order.push({index, level: child});
      level.total += child.total;
    }
    level.order.sort((a, b) => a.index - b.index);
  };
  const update = () => {
    const reached = new Set();
    measure(root, reached);
    // Closed levels stay cached, so opening one again is instant. The ones closed longest ago go first.
    for (const id of reached) { const level = levels.get(id); levels.delete(id); levels.set(id, level); }
    for (const [id, level] of levels) {
      if (levels.size <= maxLevels || reached.has(id)) break;
      levels.delete(id); level.source.dispose();
    }
    let loading = 0, error = null;
    visible = [...reached].map(id => levels.get(id));
    for (const level of visible) { loading += level.source.getSnapshot().loading; error ??= level.failed.values().next().value ?? null; }
    snapshot = Object.freeze({version, generation, refreshes, disposed, rowCount: root.total, loading, error, expandedIds: expanded});
  };
  function notify() {
    if (disposed) return;
    if (held) { changed = true; return; }
    version++;
    hold(update);
    changed = false;
    callListeners(listeners);
    ensureLater();
  }
  /** Runs `task` with notifications joined into one. */
  function hold(task) { held++; try { return task(); } finally { held--; } }
  const batch = task => { const result = hold(task); if (changed) notify(); return result; };

  /** Finds the level and place of a visible row. */
  const find = (level, index) => {
    let below = 0;
    for (const open of level.order) {
      const parent = open.index + below;
      if (index <= parent) break;
      if (index <= parent + open.level.total) return find(open.level, index - parent - 1);
      below += open.level.total;
    }
    return {level, index: index - below};
  };
  /** Loads what the viewport shows. A failed block waits for retry() instead of being asked again and again. */
  const ensure = () => {
    if (!viewport || disposed) return;
    const wanted = new Map();
    for (let index = viewport.start; index < Math.min(viewport.end, root.total); index++) {
      const place = find(root, index), block = Math.floor(place.index / blockSize);
      if (!place.level.failed.has(block)) wanted.set(`${place.level.id}:${typeof place.level.id}:${block}`, {level: place.level, block});
    }
    // An empty level has no row that could ask for it again after a refresh.
    for (const level of visible) if (level.source.getSnapshot().rowCount === 0 && !level.failed.has(0)) wanted.set(level, {level, block: 0});
    batch(() => {
      for (const {level, block} of wanted.values()) {
        level.source.getBlock(block).catch(() => {}); // onError has already noted it.
      }
    });
  };
  // Levels grow while they load, so the same viewport may show other rows a moment later.
  function ensureLater() {
    if (ensuring || !viewport) return;
    ensuring = true;
    queueMicrotask(() => { ensuring = false; ensure(); });
  }
  const start = () => {
    for (const level of levels.values()) level.source.dispose();
    levels = new Map();
    root = createLevel(null, childOf(undefined, undefined), 0);
  };
  const reset = (nextQuery = currentQuery) => {
    assertOpen();
    const validated = copyQuery(nextQuery);
    generation++;
    currentQuery = validated;
    hold(start);
    notify();
  };
  const refresh = ({parentId} = {}) => {
    assertOpen();
    refreshes++;
    batch(() => {
      for (const level of parentId === undefined ? levels.values() : levels.has(parentId) ? [levels.get(parentId)] : []) {
        level.failed.clear(); level.source.refresh();
      }
      changed = true;
    });
  };
  hold(() => { start(); update(); });

  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      if (typeof listener !== 'function') throw new TypeError('listener must be a function');
      if (disposed) return () => {};
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getEntryAt(index) {
      if (disposed || index < 0 || index >= root.total) return undefined;
      const {level, index: place} = find(root, index), node = level.source.peekRow(place);
      return node === undefined ? {type: 'loading', id: `loading:${level.id}:${place}`, depth: level.depth} : {...describe(node, level), depth: level.depth};
    },
    setViewport(range) { viewport = range; ensure(); },
    retry() {
      assertOpen();
      for (const level of levels.values()) level.failed.clear();
      notify();
      ensure();
    },
    setExpandedIds(ids) {
      assertOpen();
      const next = new Set(ids);
      for (const level of levels.values()) for (const id of level.opens.keys()) if (!next.has(id)) level.opens.delete(id);
      for (const id of next) {
        if (expanded.has(id)) continue;
        for (const level of levels.values()) {
          const found = level.source.findRow(id);
          if (found && isExpandable(found.row, level)) level.opens.set(id, {index: found.index, node: found.row});
        }
      }
      expanded = next;
      notify();
    },
    refresh, reset,
    applyTransaction(transaction) { assertOpen(); return batch(() => changes.applyTransaction(transaction, refresh)); },
    optimisticUpdate(updates) {
      assertOpen();
      const draft = batch(() => changes.optimisticUpdate(updates));
      return {commit: rows => { if (!disposed) batch(() => draft.commit(rows)); }, rollback: () => { if (!disposed) batch(draft.rollback); }};
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const level of levels.values()) level.source.dispose();
      snapshot = Object.freeze({...snapshot, version: ++version, disposed: true, loading: 0});
      callListeners(listeners);
      listeners.clear();
    },
  };
}

const needFunction = (value, name) => { if (typeof value !== 'function') throw new TypeError(`${name} must be a function`); };

/**
 * A tree whose branches load when they open. `load` receives the parent row and answers with its direct children.
 */
export function createTreeDatasource({load, getRowId, hasChildren, ...options}) {
  needFunction(load, 'load'); needFunction(getRowId, 'getRowId'); needFunction(hasChildren, 'hasChildren');
  return createLevels({...options, nodeId: getRowId, loadLevel: load,
    isExpandable: row => !!hasChildren(row),
    describe: row => ({type: 'row', id: getRowId(row), row, treeChildren: !!hasChildren(row)}),
    childOf: (row, level) => row === undefined ? {parentId: null, parent: undefined, path: []}
      : {parentId: getRowId(row), parent: row, path: [...level.context.path, getRowId(row)]},
  });
}

/** Marks what the server sent as a group, so a data row that has a `type` field is never mistaken for one. */
class Group { constructor(fields) { Object.assign(this, fields); } }

/**
 * Grouping done by the server. `load` receives `groupKeys`, the values of the groups that contain this level:
 * it answers with `{groups, rowCount}` while there are columns left to group by, and with `{rows, rowCount}` below them.
 */
export function createGroupDatasource({load, getRowId, groupBy = [], ...options}) {
  needFunction(load, 'load'); needFunction(getRowId, 'getRowId');
  const checked = list => {
    if (!Array.isArray(list) || new Set(list).size !== list.length) throw new Error('Grouping columns must be unique');
    return [...list];
  };
  let columns = checked(groupBy);
  const source = createLevels({...options,
    nodeId: node => node instanceof Group ? node.id : getRowId(node),
    isExpandable: node => node instanceof Group,
    describe: node => node instanceof Group ? {type: 'group', ...node} : {type: 'row', id: getRowId(node), row: node},
    childOf: (group, level) => ({groupKeys: group === undefined ? [] : [...level.context.groupKeys, group.key]}),
    async loadLevel(request) {
      const depth = request.groupKeys.length, result = await load({...request, groupBy: [...columns]});
      if (depth >= columns.length) return result;
      if (!Array.isArray(result?.groups)) throw new TypeError('load must return {groups, rowCount} for a grouped level');
      const columnId = columns[depth], path = request.groupKeys.flatMap((key, index) => [columns[index], key]), ids = new Set();
      return {rowCount: result.rowCount, rows: result.groups.map(({key, rowCount = 0, aggregates = {}}) => {
        // The same IDs as client-side grouping, so saved views keep their open groups.
        const id = `group:${tupleKey([...path, columnId, key])}`;
        checkRowId(id, ids);
        return new Group({id, key, columnId, rowCount, aggregates});
      })};
    },
  });
  return {...source, getGroupBy: () => [...columns],
    setGroupBy(next) { const valid = checked(next); columns = valid; source.setExpandedIds([]); source.reset(); }};
}
