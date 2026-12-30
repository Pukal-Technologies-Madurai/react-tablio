'use client';
import {useCallback, useMemo, useRef, useState} from 'react';
import {applyTransaction, valueOf} from './core.js';
import {moveRow} from './drag.js';

/** Writes one value into a copy of the row, through the column's valueSetter when it has one. */
export function writeValue(row, column, value) {
  if (column.valueSetter) return column.valueSetter({row, value});
  const field = column.field ?? column.id;
  if (String(field).includes('.') && !Object.prototype.hasOwnProperty.call(row, field)) {
    throw new Error('Nested editable columns require a valueSetter');
  }
  return Object.is(valueOf(row, column), value) ? row : {...row, [field]: value};
}
/** Checks a complete batch before any of it is applied. Returns the changed rows by ID. */
export function applyChanges(rows, changes, {getRowId, columns}) {
  const byId = new Map(rows.map(row => [getRowId(row), row]));
  const byColumn = new Map(columns.map(column => [column.id, column]));
  for (const change of changes) {
    const row = byId.get(change.id), column = byColumn.get(change.columnId);
    if (!row || !column) throw new Error('Edit refers to an unknown row or column');
    if (!(typeof column.editable === 'function' ? column.editable(row) : column.editable)) throw new Error('Column is not editable');
    const error = column.validate?.(change.value, row);
    if (error) throw new Error(error);
    byId.set(change.id, writeValue(row, column, change.value));
  }
  return byId;
}

/** Immutable, application-owned edit history. Validation completes before committing a batch. */
export function useGridHistory(initialRows, {getRowId, columns, limit = 50}) {
  if (!Number.isInteger(limit) || limit < 1) throw new RangeError('History limit must be a positive integer');
  const [snapshot, setSnapshot] = useState(() => ({rows: initialRows, past: [], future: []}));
  const current = useRef(snapshot);
  const publish = useCallback(next => {current.current = next; setSnapshot(next);}, []);
  const commit = useCallback(next => {
    const previous = current.current;
    if (next === previous.rows) return;
    publish({rows: next, past: [...previous.past, previous.rows].slice(-limit), future: []});
  }, [limit, publish]);
  const onPasteCells = useCallback(changes => {
    if (!changes.length) return;
    const byId = applyChanges(current.current.rows, changes, {getRowId, columns});
    const next = current.current.rows.map(row => byId.get(getRowId(row)));
    if (next.some((row, index) => row !== current.current.rows[index])) commit(next);
  }, [columns, getRowId, commit]);
  const onCellEdit = useCallback(change => onPasteCells([change]), [onPasteCells]);
  const undo = useCallback(() => {
    const s = current.current;
    if (s.past.length) publish({rows: s.past.at(-1), past: s.past.slice(0, -1), future: [s.rows, ...s.future].slice(0, limit)});
  }, [publish, limit]);
  const redo = useCallback(() => {
    const s = current.current;
    if (s.future.length) publish({rows: s.future[0], past: [...s.past, s.rows].slice(-limit), future: s.future.slice(1)});
  }, [publish, limit]);
  const reset = useCallback(rows => publish({rows, past: [], future: []}), [publish]);
  const transaction = useCallback(change => commit(applyTransaction(current.current.rows, getRowId, change)), [commit, getRowId]);
  const onRowReorder = useCallback(move => commit(moveRow(current.current.rows, getRowId, move)), [commit, getRowId]);
  return {rows: snapshot.rows, onCellEdit, onPasteCells, onRowReorder, undo, redo, reset, transaction,
    canUndo: snapshot.past.length > 0, canRedo: snapshot.future.length > 0};
}

const NO_EDITS = new Map();
/**
 * Holds edits as drafts over `rows` until save() sends them all at once.
 * The application still owns `rows`: onSave must store the changes and update them.
 */
export function useBatchEditing(rows, {getRowId, columns, onSave}) {
  const [edits, setEdits] = useState(NO_EDITS); // row ID → column ID → {value}
  const [saving, setSaving] = useState(false), [error, setError] = useState(null);
  const current = useRef(edits), request = useRef(null);
  const publish = useCallback(next => {current.current = next; setEdits(next);}, []);
  // Drafts are replayed over the latest rows, so a refresh from the server does not lose them.
  const state = useMemo(() => {
    if (!edits.size) return {rows, changes: [], drafts: new Map()};
    const byColumn = new Map(columns.map(column => [column.id, column])), changes = [], drafts = new Map();
    const next = rows.map(row => {
      const id = getRowId(row), cells = edits.get(id);
      if (!cells) return row;
      let draft = row;
      for (const [columnId, {value}] of cells) {
        const column = byColumn.get(columnId);
        if (!column) continue;
        const previousValue = valueOf(row, column);
        if (Object.is(previousValue, value)) continue;
        draft = writeValue(draft, column, value);
        changes.push({id, row, columnId, value, previousValue});
        if (!drafts.has(id)) drafts.set(id, new Map());
        drafts.get(id).set(columnId, previousValue);
      }
      return draft;
    });
    return {rows: next, changes, drafts};
  }, [rows, edits, columns, getRowId]);
  const latest = useRef(null);
  latest.current = {state, rows, onSave};

  const onPasteCells = useCallback(changes => {
    if (!changes.length) return;
    applyChanges(latest.current.state.rows, changes, {getRowId, columns});
    const originals = new Map(latest.current.rows.map(row => [getRowId(row), row]));
    const byColumn = new Map(columns.map(column => [column.id, column]));
    const next = new Map(current.current);
    for (const {id, columnId, value} of changes) {
      const cells = new Map(next.get(id));
      // Typing the original value back is not a change.
      if (Object.is(valueOf(originals.get(id), byColumn.get(columnId)), value)) cells.delete(columnId);
      else cells.set(columnId, {value});
      if (cells.size) next.set(id, cells); else next.delete(id);
    }
    setError(null); publish(next);
  }, [getRowId, columns, publish]);
  const onCellEdit = useCallback(change => onPasteCells([change]), [onPasteCells]);
  const discard = useCallback(() => {setError(null); publish(NO_EDITS);}, [publish]);
  const revertCell = useCallback((id, columnId) => {
    if (!current.current.get(id)?.has(columnId)) return;
    const next = new Map(current.current), cells = new Map(next.get(id));
    cells.delete(columnId);
    if (cells.size) next.set(id, cells); else next.delete(id);
    publish(next);
  }, [publish]);
  /** Resolves to true when saved. On failure the drafts stay and `error` is set. */
  const save = useCallback(() => {
    if (request.current) return request.current;
    const sent = current.current, {state: snapshot, onSave: send} = latest.current;
    if (!snapshot.changes.length) {publish(NO_EDITS); return Promise.resolve(true);}
    setSaving(true); setError(null);
    request.current = Promise.resolve().then(() => send(snapshot.changes)).then(() => {
      // Keep whatever was typed while the request was running.
      const next = new Map();
      for (const [id, cells] of current.current) {
        const remaining = new Map([...cells].filter(([columnId, edit]) => sent.get(id)?.get(columnId) !== edit));
        if (remaining.size) next.set(id, remaining);
      }
      publish(next);
      return true;
    }).catch(cause => {setError(cause); return false;}).finally(() => {request.current = null; setSaving(false);});
    return request.current;
  }, [publish]);
  const getCellFormat = useCallback(({rowId, columnId}) => {
    const cells = state.drafts.get(rowId);
    return cells?.has(columnId) ? {className: 'pg-cell-changed', title: `Unsaved. Was: ${String(cells.get(columnId) ?? '') || '(empty)'}`} : undefined;
  }, [state]);
  return {rows: state.rows, changes: state.changes, hasChanges: state.changes.length > 0, saving, error,
    onCellEdit, onPasteCells, save, discard, revertCell, getCellFormat};
}
