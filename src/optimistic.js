'use client';
import {useCallback, useMemo, useRef, useState} from 'react';
import {applyChanges, writeValue} from './editing.js';

const NO_MARKS = new Map();
/**
 * Shows edits at once, sends them, and takes them back when the server refuses.
 * `begin(changes)` shows a checked batch and returns {commit, rollback}.
 */
function useCellSaves({begin, save, onError}) {
  const [marks, setMarks] = useState(NO_MARKS); // row ID → column ID → {batch, error}
  const [failures, setFailures] = useState([]), [pending, setPending] = useState(0);
  const latest = useRef(null), queues = useRef(new Map());
  latest.current = {begin, save, onError};
  const mark = useCallback((changes, next, when = () => true) => setMarks(current => {
    const result = new Map(current);
    for (const {id, columnId} of changes) {
      const cells = new Map(result.get(id));
      if (!when(cells.get(columnId))) continue;
      if (next) cells.set(columnId, next); else cells.delete(columnId);
      if (cells.size) result.set(id, cells); else result.delete(id);
    }
    return result;
  }), []);
  const send = useCallback(changes => {
    if (!changes.length) return Promise.resolve(true);
    const draft = latest.current.begin(changes), batch = {}, ids = [...new Set(changes.map(change => change.id))];
    const ownMark = cell => cell?.batch === batch;
    // Saves of one row run in order, so an older value never reaches the server last.
    const earlier = ids.map(id => queues.current.get(id)).filter(Boolean);
    setPending(count => count + 1);
    mark(changes, {batch});
    // A new value answers an earlier failure of the same cell.
    const touched = new Set(changes.map(change => JSON.stringify([change.id, change.columnId])));
    setFailures(list => list.filter(failure => !failure.changes.some(change => touched.has(JSON.stringify([change.id, change.columnId])))));
    const run = Promise.all(earlier).then(() => latest.current.save(changes)).then(rows => {
      draft.commit(rows);
      mark(changes, null, ownMark);
      return true;
    }).catch(cause => {
      draft.rollback();
      mark(changes, {batch, error: String(cause?.message ?? cause)}, ownMark);
      setFailures(list => [...list, {batch, error: cause, changes}]);
      latest.current.onError?.(cause, changes);
      return false;
    }).finally(() => {
      setPending(count => count - 1);
      for (const id of ids) if (queues.current.get(id) === run) queues.current.delete(id);
    });
    for (const id of ids) queues.current.set(id, run);
    return run;
  }, [mark]);
  const forget = useCallback(list => {
    for (const {batch, changes} of list) mark(changes, null, cell => cell?.batch === batch);
    setFailures(current => current.filter(failure => !list.includes(failure)));
  }, [mark]);
  const dismiss = useCallback(() => forget(failures), [forget, failures]);
  const retry = useCallback(() => {forget(failures); return Promise.all(failures.map(failure => send(failure.changes))).then(results => results.every(Boolean));}, [forget, failures, send]);
  const getCellFormat = useCallback(({rowId, columnId}) => {
    const cell = marks.get(rowId)?.get(columnId);
    return !cell ? undefined : cell.error === undefined ? {className: 'pg-cell-saving', title: 'Saving…'} : {className: 'pg-cell-failed', title: `Not saved: ${cell.error}`};
  }, [marks]);
  const onCellEdit = useCallback(change => {send([change]);}, [send]), onPasteCells = useCallback(changes => {send(changes);}, [send]);
  return {onCellEdit, onPasteCells, send, getCellFormat, saving: pending > 0, failures, retry, dismiss};
}

/** Groups a checked batch by row, as {id, change: row => row}. */
function rowSteps(changes, columns) {
  const byColumn = new Map(columns.map(column => [column.id, column])), byRow = new Map();
  for (const change of changes) byRow.set(change.id, [...(byRow.get(change.id) ?? []), change]);
  return [...byRow].map(([id, cells]) => ({id, change: row => cells.reduce((current, cell) => writeValue(current, byColumn.get(cell.columnId), cell.value), row)}));
}

/** Optimistic editing for rows of a remote datasource. `save` may return the saved rows. */
export function useRemoteEditing(datasource, {columns, save, onError}) {
  return useCellSaves({save, onError, begin(changes) {
    // Every change brings its own row, because the datasource may not have it in its cache anymore.
    const ids = new Map(changes.map(change => [change.row, change.id]));
    applyChanges([...new Map(changes.map(change => [change.id, change.row])).values()], changes, {columns, getRowId: row => ids.get(row)});
    return datasource.optimisticUpdate(rowSteps(changes, columns));
  }});
}

/** Optimistic editing for rows the application owns. `save` must store the changes and update `rows` before it resolves. */
export function useOptimisticEditing(rows, {getRowId, columns, save, onError}) {
  const [drafts, setDrafts] = useState([]);
  const shown = useMemo(() => {
    if (!drafts.length) return rows;
    const steps = new Map();
    for (const draft of drafts) for (const {id, change} of draft) steps.set(id, [...(steps.get(id) ?? []), change]);
    return rows.map(row => (steps.get(getRowId(row)) ?? []).reduce((current, change) => change(current), row));
  }, [rows, drafts, getRowId]);
  const saves = useCellSaves({save, onError, begin(changes) {
    applyChanges(shown, changes, {getRowId, columns});
    const draft = rowSteps(changes, columns), close = () => setDrafts(list => list.filter(item => item !== draft));
    setDrafts(list => [...list, draft]);
    return {commit: close, rollback: close};
  }});
  return {rows: shown, ...saves};
}
