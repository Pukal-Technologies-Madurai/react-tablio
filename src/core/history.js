/** Immutable snapshots are application-owned; storing a snapshot does not clone it. */
export function createHistory(initial, {limit = 100} = {}) {
  if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError('History limit must be a positive integer');
  let current = initial;
  const past = [], future = [];
  return {
    get value() {return current;},
    get canUndo() {return past.length > 0;},
    get canRedo() {return future.length > 0;},
    commit(next) {
      if (Object.is(next, current)) return current;
      past.push(current); if (past.length > limit) past.shift();
      current = next; future.length = 0; return current;
    },
    undo() {if (past.length) {future.push(current); current = past.pop();} return current;},
    redo() {if (future.length) {past.push(current); current = future.pop();} return current;},
    clear(next = current) {past.length = 0; future.length = 0; current = next; return current;}
  };
}
