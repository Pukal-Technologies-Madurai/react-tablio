import {requireColumn, valueOf} from './columns.js';

export const aggregationNames = new Set(['sum', 'count', 'avg', 'min', 'max', 'first', 'last']);

/** Compensated sum avoids avoidable accumulation error; ignores nonfinite input. */
export function aggregate(values) {
  let sum = 0, correction = 0, count = 0, min = Infinity, max = -Infinity;
  for (const v of values) if (typeof v === 'number' && Number.isFinite(v)) { const y = v - correction, t = sum + y; correction = (t - sum) - y; sum = t; count++; min = Math.min(min, v); max = Math.max(max, v); }
  return {count, sum, min: count ? min : null, max: count ? max : null, mean: count ? sum / count : null};
}

export function aggregationSpecs(aggregations, byId) {
  return Object.entries(aggregations).map(([id, operation]) => {
    if (!aggregationNames.has(operation)) throw new Error(`Unsupported aggregation: ${operation}`);
    return {id, operation, column: requireColumn(byId, id)};
  });
}
export function createAccumulator(specs) {
  return specs.map(() => ({count: 0, sum: 0, correction: 0, min: Infinity, max: -Infinity, first: undefined, last: undefined, seen: 0}));
}
export function accumulate(states, specs, row) {
  for (let i = 0; i < specs.length; i++) {
    const value = valueOf(row, specs[i].column), state = states[i];
    if (!state.seen++) state.first = value;
    state.last = value;
    if (value != null) state.count++;
    if (typeof value === 'number' && Number.isFinite(value)) {
      const y = value - state.correction, next = state.sum + y;
      state.correction = (next - state.sum) - y;
      state.sum = next;
      state.numericCount = (state.numericCount ?? 0) + 1;
      state.min = Math.min(state.min, value);
      state.max = Math.max(state.max, value);
    }
  }
}
export function finishAccumulator(states, specs) {
  return Object.fromEntries(specs.map((spec, index) => {
    const state = states[index];
    let result;
    switch (spec.operation) {
      case 'sum': result = state.sum; break;
      case 'count': result = state.count; break;
      case 'avg': result = state.numericCount ? state.sum / state.numericCount : null; break;
      case 'min': result = state.numericCount ? state.min : null; break;
      case 'max': result = state.numericCount ? state.max : null; break;
      case 'first': result = state.first; break;
      case 'last': result = state.last; break;
    }
    return [spec.id, result];
  }));
}
