/**
 * Remembers columns, sorting, filters, page size and density in localStorage, and restores them on the next visit.
 * The selection, the page and open rows are left out: they rarely make sense later.
 */
export function persistState({key, storage, include}) {
  if (typeof key !== 'string' || !key) throw new TypeError('persistState requires a key');
  // Reading window.localStorage throws when the browser blocks storage.
  const open = () => {try {return storage ?? window.localStorage;} catch {return null;}};
  return {
    name: `persist-state:${key}`,
    setup(api) {
      let saved;
      try {saved = JSON.parse(open()?.getItem(key) ?? 'null');} catch {return;}
      if (!saved || typeof saved !== 'object') return;
      // A saved view may name columns that no longer exist. The current view is better than an error.
      try {api.restoreState({...api.getState(), ...saved, version: 2});} catch {/* Keep the defaults. */}
    },
    onStateChange(state) {
      const {columns, sort, query, columnFilters, pageSize, density, groupBy, aggregations} = state;
      const all = {columns, sort, query, columnFilters, pageSize, density, ...(groupBy && {groupBy, aggregations})};
      const kept = include ? Object.fromEntries(Object.entries(all).filter(([name]) => include.includes(name))) : all;
      try {open()?.setItem(key, JSON.stringify(kept));} catch {/* Storage is full or blocked. */}
    },
  };
}
