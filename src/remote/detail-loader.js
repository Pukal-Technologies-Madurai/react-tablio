import {callListeners, checkAge, integer, toError} from './shared.js';

/**
 * Loads one record per opened row, such as the lines of an order. Results are cached by row ID,
 * because a detail panel is removed from the page whenever it scrolls out of view.
 */
export function createDetailLoader({load, maxEntries = 50, maxAge = Infinity}) {
  if (typeof load !== 'function') throw new TypeError('load must be a function');
  integer(maxEntries, 'maxEntries');
  checkAge(maxAge);
  const entries = new Map(), watchers = new Map(); // row ID → {status, data, error, loadedAt} | listeners
  const requests = new Map();
  let disposed = false;
  const set = (id, entry) => {
    entries.delete(id); entries.set(id, Object.freeze(entry));
    for (const old of entries.keys()) {
      if (entries.size <= maxEntries) break;
      // A record on the screen, or on its way, must stay.
      if (old !== id && !watchers.has(old) && !requests.has(old)) entries.delete(old);
    }
    callListeners(watchers.get(id) ?? []);
  };
  const start = (id, row) => {
    const before = entries.get(id), controller = new AbortController(), request = {controller};
    requests.set(id, request);
    const settle = entry => { if (requests.get(id) !== request) return; requests.delete(id); set(id, entry); };
    set(id, {status: 'loading', data: before?.data, error: null});
    request.promise = Promise.resolve().then(() => load({id, row, signal: controller.signal})).then(
      data => settle({status: 'ready', data, error: null, loadedAt: Date.now()}),
      error => settle({status: 'error', data: before?.data, error: toError(error)}));
    return request.promise;
  };
  const cancel = id => { requests.get(id)?.controller.abort(); requests.delete(id); };
  return {
    peek: id => entries.get(id),
    /** Loads the record unless a fresh one is cached. Never rejects: the outcome is in peek(id). */
    load(id, row, {force = false} = {}) {
      if (disposed) return Promise.reject(new Error('Detail loader is disposed'));
      const entry = entries.get(id);
      if (!force) {
        if (requests.has(id)) return requests.get(id).promise;
        if (entry?.status === 'ready' && Date.now() - entry.loadedAt < maxAge) { entries.delete(id); entries.set(id, entry); return Promise.resolve(); }
      }
      cancel(id);
      return start(id, row);
    },
    /** Forgets one record or all of them. Records on the screen load again and stay visible meanwhile. */
    invalidate(id) {
      for (const key of id === undefined ? [...entries.keys()] : [id]) {
        if (!entries.has(key)) continue;
        cancel(key);
        if (watchers.has(key)) set(key, {...entries.get(key), status: 'stale'}); else entries.delete(key);
      }
    },
    subscribe(id, listener) {
      if (disposed) return () => {};
      if (!watchers.has(id)) watchers.set(id, new Set());
      watchers.get(id).add(listener);
      return () => { const list = watchers.get(id); if (list?.delete(listener) && !list.size) watchers.delete(id); };
    },
    dispose() {
      disposed = true;
      for (const id of [...requests.keys()]) cancel(id);
      entries.clear(); watchers.clear();
    },
  };
}
