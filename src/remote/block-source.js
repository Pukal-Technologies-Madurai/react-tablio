import {createRowChanges} from './row-changes.js';
import {abortError, awaitWithSignal, callListeners, checkAge, copyQuery, integer, toError} from './shared.js';

/**
 * Bounded, deduplicated block loading with explicit transport and generation isolation.
 * A caller's signal cancels its wait; reset/dispose abort the shared transport.
 * load must settle after abort to free its concurrency slot. An uncooperative load
 * never allows another physical load to exceed maxConcurrent.
 * `shared` is internal: a tree of levels passes one set of row changes to the cache of every level.
 */
export function createBlockDatasource({load, blockSize = 200, maxBlocks = 20, maxConcurrent = 4, maxPending = 64, query = {},
  getRowId, getRowVersion, maxAge = Infinity, prefetchBlocks = 0}, shared = {}) {
  if (typeof load !== 'function') throw new TypeError('load must be a function');
  integer(blockSize, 'blockSize');
  integer(maxBlocks, 'maxBlocks');
  integer(maxConcurrent, 'maxConcurrent');
  integer(maxPending, 'maxPending');
  integer(prefetchBlocks, 'prefetchBlocks', 0);
  checkAge(maxAge);
  const changes = shared.changes ?? createRowChanges({getRowId, getRowVersion});
  let currentQuery = copyQuery(query);
  let generation = 0;
  let disposed = false;
  let rowCount;
  let meta;
  let refreshes = 0;
  let lastError = null;
  let version = 0;
  let lastFirst = 0;
  let stats = {hits: 0, misses: 0, evictions: 0};
  const cache = new Map(); // block index → {block, loadedAt, stale}
  const pending = new Map();
  const active = new Set();
  const queue = [];
  const listeners = new Set();
  const createSnapshot = () => Object.freeze({version, generation, refreshes, disposed, rowCount, meta, loading: pending.size, error: lastError, cachedBlocks: Object.freeze([...cache.keys()]), loadingBlocks: Object.freeze([...pending.keys()])});
  let snapshot = createSnapshot();

  const notify = () => { version++; snapshot = createSnapshot(); callListeners(listeners); };
  const assertOpen = () => { if (disposed) throw new Error('Datasource is disposed'); };
  const touch = index => {
    const value = cache.get(index);
    if (value) { cache.delete(index); cache.set(index, value); }
    return value;
  };
  const isStale = entry => entry.stale || Date.now() - entry.loadedAt >= maxAge;
  const viewOf = block => changes.hasDrafts() ? Object.freeze({...block, rows: block.rows.map(changes.view)}) : block;
  const disconnect = changes.connect({
    apply(updates, found) {
      let changed = false;
      for (const entry of cache.values()) {
        let rows;
        entry.block.rows.forEach((row, index) => {
          const id = changes.getRowId(row), change = updates.get(id);
          if (!change) return;
          found.add(id);
          const next = change(row);
          if (next !== row) (rows ??= [...entry.block.rows])[index] = next;
        });
        if (rows) { entry.block = Object.freeze({...entry.block, rows}); changed = true; }
      }
      if (changed) notify();
    },
    redraw: notify,
  });
  const abandon = (request, message) => {
    request.controller.abort(); request.reject(abortError(message));
    if (request.token) changes.endLoad(request.token);
  };

  /** A new total makes blocks past the end, and a last block that has to grow, out of date. */
  const setRowCount = next => {
    if (rowCount === next) return;
    rowCount = next;
    for (const [index, entry] of cache) {
      const start = index * blockSize;
      if (start >= next && index > 0) cache.delete(index);
      else if (entry.block.rows.length !== Math.min(blockSize, next - start)) entry.stale = true;
    }
  };

  const store = (request, result) => {
    if (!result || !Array.isArray(result.rows) || result.rows.length > blockSize) throw new TypeError('load must return {rows} containing at most blockSize rows');
    if (result.rowCount !== undefined) integer(result.rowCount, 'rowCount', 0);
    const start = request.index * blockSize;
    if (result.rowCount !== undefined && start < result.rowCount && result.rows.length > result.rowCount - start) throw new RangeError('Rows exceed declared rowCount');
    if (result.rowCount !== undefined && start >= result.rowCount && result.rows.length) throw new RangeError('Rows exceed declared rowCount');
    if (result.rowCount !== undefined && result.rows.length !== Math.max(0, Math.min(blockSize, result.rowCount - start))) throw new RangeError('Rows must fill the requested block up to the declared rowCount');
    if (result.rowCount !== undefined) setRowCount(result.rowCount);
    else if (result.rows.length < blockSize && (result.rows.length > 0 || start === 0 || cache.get(request.index - 1)?.block.rows.length === blockSize)) setRowCount(start + result.rows.length);
    if (result.meta !== undefined) meta = result.meta;
    const block = Object.freeze({rows: changes.catchUp(result.rows, request.token), startRow: start, rowCount});
    lastError = null;
    cache.delete(request.index);
    cache.set(request.index, {block, loadedAt: Date.now(), stale: request.outdated});
    while (cache.size > maxBlocks) { cache.delete(cache.keys().next().value); stats.evictions++; }
    shared.onBlock?.(block);
    return block;
  };

  const pump = () => {
    while (!disposed && active.size < maxConcurrent && queue.length) {
      const request = queue.shift();
      if (request.generation !== generation || request.controller.signal.aborted) continue;
      active.add(request);
      request.outdated = false;
      request.token = changes.beginLoad();
      let again = false;
      Promise.resolve().then(() => {
        if (request.controller.signal.aborted) throw abortError();
        return load({startRow: request.index * blockSize, endRow: (request.index + 1) * blockSize, query: copyQuery(currentQuery), signal: request.controller.signal});
      }).then(result => {
        if (disposed || request.generation !== generation || request.controller.signal.aborted) throw abortError('Stale datasource result');
        const block = store(request, result);
        // refresh() was called while this block was on its way, so show it and ask once more.
        again = request.outdated;
        if (!again && pending.get(request.index) === request) pending.delete(request.index);
        notify();
        if (!again) request.resolve(viewOf(block));
      }).catch(error => {
        const failure = toError(error);
        // Nobody asked for a prefetched block yet, so its failure stays silent.
        if (!disposed && request.wanted && request.generation === generation && !request.controller.signal.aborted) { lastError = failure; shared.onError?.(request.index, failure); }
        if (pending.get(request.index) === request) pending.delete(request.index);
        notify();
        request.reject(failure);
      }).finally(() => {
        active.delete(request);
        changes.endLoad(request.token);
        if (again && !disposed && request.generation === generation) queue.push(request);
        else if (pending.get(request.index) === request) pending.delete(request.index);
        pump();
      });
    }
  };

  const request = (index, wanted) => {
    let job = pending.get(index);
    if (!job) {
      if (pending.size >= maxPending) return Promise.reject(new Error('Datasource request queue capacity exceeded'));
      job = {index, generation, wanted, controller: new AbortController()};
      job.promise = new Promise((resolve, reject) => { job.resolve = resolve; job.reject = reject; });
      pending.set(index, job);
      queue.push(job);
      notify();
      pump();
    }
    job.wanted ||= wanted;
    return job.promise;
  };
  const getBlock = (index, {signal} = {}) => {
    assertOpen();
    integer(index, 'block index', 0);
    if (!Number.isSafeInteger((index + 1) * blockSize)) throw new RangeError('Block offsets exceed the safe integer range');
    if (signal?.aborted) return Promise.reject(abortError());
    const hit = touch(index);
    if (hit && !isStale(hit)) { stats.hits++; return awaitWithSignal(Promise.resolve(viewOf(hit.block)), signal); }
    stats.misses++;
    return awaitWithSignal(request(index, true), signal);
  };
  /** Loads the next blocks in the direction of travel, but never so many that they push out the visible ones. */
  const prefetch = (first, last) => {
    const step = first < lastFirst ? -1 : 1;
    lastFirst = first;
    for (let distance = 1; distance <= Math.min(prefetchBlocks, maxBlocks - (last - first + 1)); distance++) {
      const index = step < 0 ? first - distance : last + distance, entry = cache.get(index);
      if (index < 0 || (rowCount !== undefined && index * blockSize >= rowCount) || pending.size >= maxPending) return;
      if (!pending.has(index) && (!entry || isStale(entry))) request(index, false).catch(() => {});
    }
  };
  const refresh = ({startRow = 0, endRow = Infinity} = {}) => {
    assertOpen();
    const affected = index => index * blockSize < endRow && (index + 1) * blockSize > startRow;
    for (const [index, entry] of cache) if (affected(index)) entry.stale = true;
    for (const job of active) if (job.generation === generation && affected(job.index)) job.outdated = true;
    refreshes++;
    lastError = null;
    notify();
  };

  return {
    blockSize,
    getBlock,
    async getRows(startRow, endRow, options = {}) {
      assertOpen();
      integer(startRow, 'startRow', 0);
      integer(endRow, 'endRow', 0);
      if (endRow < startRow) throw new RangeError('endRow must be >= startRow');
      if (endRow === startRow) return [];
      const first = Math.floor(startRow / blockSize);
      const last = Math.floor((endRow - 1) / blockSize);
      if (last - first + 1 > maxPending) throw new RangeError('Requested range exceeds datasource request capacity; load smaller windows');
      const wanted = Promise.all(Array.from({length: last - first + 1}, (_, offset) => getBlock(first + offset, options)));
      if (prefetchBlocks) prefetch(first, last);
      const rows = [];
      for (const block of await wanted) {
        const start = Math.max(0, startRow - block.startRow);
        const end = Math.min(block.rows.length, endRow - block.startRow);
        for (let index = start; index < end; index++) rows.push(block.rows[index]);
      }
      return rows;
    },
    peekRow(index) {
      integer(index, 'row index', 0);
      if (disposed) return undefined;
      return changes.view(touch(Math.floor(index / blockSize))?.block.rows[index % blockSize]);
    },
    findRow(id) {
      changes.needId();
      for (const {block} of cache.values()) {
        const index = block.rows.findIndex(row => changes.getRowId(row) === id);
        if (index >= 0) return {index: block.startRow + index, row: changes.view(block.rows[index])};
      }
      return undefined;
    },
    getSnapshot: () => snapshot,
    getCacheStats() {
      let rows = 0, stale = 0;
      for (const entry of cache.values()) { rows += entry.block.rows.length; if (isStale(entry)) stale++; }
      return {...stats, blocks: cache.size, rows, staleBlocks: stale};
    },
    subscribe(listener) {
      if (typeof listener !== 'function') throw new TypeError('listener must be a function');
      if (disposed) return () => {};
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    refresh,
    applyTransaction(transaction) { assertOpen(); return changes.applyTransaction(transaction, refresh); },
    optimisticUpdate(updates) { assertOpen(); return changes.optimisticUpdate(updates); },
    reset(nextQuery = currentQuery) {
      assertOpen();
      const validated = copyQuery(nextQuery);
      generation++;
      currentQuery = validated;
      rowCount = undefined;
      meta = undefined;
      lastError = null;
      cache.clear();
      queue.length = 0;
      for (const job of pending.values()) abandon(job, 'Datasource reset');
      pending.clear();
      notify();
      pump();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      generation++;
      for (const job of pending.values()) abandon(job, 'Datasource disposed');
      pending.clear();
      queue.length = 0;
      cache.clear();
      disconnect();
      notify();
      listeners.clear();
    },
  };
}
