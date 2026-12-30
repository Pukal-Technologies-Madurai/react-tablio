/**
 * Changes made to rows after the server sent them: confirmed ones, such as a live message, and drafts,
 * which are optimistic edits that can still be taken back. Several block caches can share one instance.
 */
export function createRowChanges({getRowId, getRowVersion}) {
  let sequence = 0, log = [];
  const loads = new Set(), drafts = new Map(), caches = new Set();
  const needId = () => { if (typeof getRowId !== 'function') throw new TypeError('Changing rows requires the getRowId option'); };
  /** With getRowVersion, a message that arrives late never replaces a newer row. */
  const newer = (old, next) => getRowVersion && getRowVersion(next) < getRowVersion(old) ? old : next;
  const publish = changes => {
    sequence++;
    // A load that is already running may answer with rows from before this change.
    if (loads.size) log.push({sequence, changes});
    const found = new Set();
    for (const cache of [...caches]) cache.apply(changes, found);
    return found;
  };
  const refreshView = () => { for (const cache of [...caches]) cache.redraw(); };
  return {
    getRowId, needId,
    connect(cache) { caches.add(cache); return () => caches.delete(cache); },
    beginLoad() { const load = {sequence}; loads.add(load); return load; },
    endLoad(load) {
      if (!loads.delete(load)) return;
      const oldest = Math.min(...[...loads].map(item => item.sequence));
      log = log.filter(entry => entry.sequence > oldest);
    },
    /** Replays what changed while the rows were on their way. */
    catchUp(rows, load) {
      const missed = log.filter(entry => entry.sequence > load.sequence);
      return missed.length ? rows.map(row => missed.reduce((current, {changes}) => changes.get(getRowId(row))?.(current) ?? current, row)) : rows;
    },
    hasDrafts: () => drafts.size > 0,
    /** The row with its drafts applied. Stays the same object until something changes. */
    view(row) {
      const draft = drafts.size && row !== undefined ? drafts.get(getRowId(row)) : undefined;
      if (!draft) return row;
      if (draft.base !== row) { draft.base = row; draft.shown = draft.steps.reduce((current, {change}) => change(current), row); }
      return draft.shown;
    },
    /** Applies a confirmed transaction to the cached rows. Rows that appear or disappear shift the others, so they need `refresh`. */
    applyTransaction({add = [], update = [], patch = [], upsert = [], remove = []}, refresh) {
      needId();
      const changes = new Map();
      const queue = (id, change) => { const before = changes.get(id); changes.set(id, before ? row => change(before(row)) : change); };
      for (const row of update) queue(getRowId(row), old => newer(old, row));
      for (const {id, changes: fields} of patch) queue(id, old => newer(old, {...old, ...fields}));
      for (const row of upsert) queue(getRowId(row), old => newer(old, row));
      const found = changes.size ? publish(changes) : new Set();
      const refreshed = add.length > 0 || remove.length > 0 || upsert.some(row => !found.has(getRowId(row)));
      if (refreshed) refresh();
      return {updated: found.size, refreshed};
    },
    /** Shows `changes`, a list of {id, change: row => row}, until they are committed or rolled back. */
    optimisticUpdate(changes) {
      needId();
      let open = true;
      const steps = changes.map(({id, change}) => ({id, change}));
      for (const step of steps) {
        const draft = drafts.get(step.id) ?? {steps: []};
        drafts.set(step.id, {steps: [...draft.steps, step]});
      }
      refreshView();
      const close = () => {
        if (!open) return false;
        open = false;
        for (const step of steps) {
          const rest = drafts.get(step.id).steps.filter(item => item !== step);
          if (rest.length) drafts.set(step.id, {steps: rest}); else drafts.delete(step.id);
        }
        return true;
      };
      return {
        /** Keeps the change. `rows` are the saved rows, when the server returned them. */
        commit(rows) {
          if (!close()) return;
          const saved = new Map((Array.isArray(rows) ? rows : []).map(row => [getRowId(row), row])), confirmed = new Map();
          for (const {id, change} of steps) {
            const before = confirmed.get(id);
            confirmed.set(id, saved.has(id) ? old => newer(old, saved.get(id)) : before ? row => change(before(row)) : change);
          }
          publish(confirmed); refreshView();
        },
        rollback() { if (close()) refreshView(); },
      };
    },
  };
}
