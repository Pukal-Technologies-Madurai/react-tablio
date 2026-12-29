/** Upgrades older snapshots. Version 1 had no expansion fields, so none are invented here. */
export function migrateGridState(state) {
  if (state?.version === 1) return {...state, version: 2};
  if (state?.version !== 2) throw new Error('Unsupported grid state version');
  return state;
}

export function resolvedColumnState(columns, state) {
  const overrides = new Map(state.map(item => [item.id, item]));
  return columns.map((column, index) => {
    const value = {...column, ...overrides.get(column.id)};
    return {id: column.id, width: Math.max(value.minWidth ?? 48, Math.min(value.width ?? 160, value.maxWidth ?? 2000)),
      hidden: !!value.hidden, pinned: value.pinned ?? null, order: value.order ?? index};
  });
}

export function validateColumnState(state, columns) {
  if (!Array.isArray(state)) throw new TypeError('Column state must be an array');
  const allowed = new Set(columns.map(column => column.id)), seen = new Set();
  return state.filter(item => allowed.has(item?.id)).map(item => {
    if (seen.has(item.id)) throw new Error(`Duplicate column state: ${item.id}`);
    seen.add(item.id);
    if (item.width !== undefined && (!Number.isFinite(item.width) || item.width < 1)) throw new RangeError('Invalid column width');
    if (item.order !== undefined && !Number.isFinite(item.order)) throw new RangeError('Invalid column order');
    if (item.pinned != null && !['left', 'right'].includes(item.pinned)) throw new TypeError('Invalid column pin');
    return {id: item.id, ...(item.width !== undefined && {width: item.width}),
      ...(item.order !== undefined && {order: item.order}), ...(item.hidden !== undefined && {hidden: !!item.hidden}),
      ...(item.pinned !== undefined && {pinned: item.pinned})};
  });
}

/** Saved state lists every width. A width that equals its default is left out, so it can still stretch. */
export function withoutDefaultWidths(state, columns) {
  const defaults = new Map(columns.map(column => [column.id, column.width ?? 160]));
  return state.map(({width, ...item}) => width === undefined || width === defaults.get(item.id) ? item : {...item, width});
}
