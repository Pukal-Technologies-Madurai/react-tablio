'use client';
import {useCallback, useEffect, useReducer, useRef} from 'react';
import {createEditSession} from '../core/edit-session.js';
import {valueOf} from '../core/columns.js';
import {canEdit} from '../grid/shared.js';

/**
 * Edits one cell at a time with the same parse, validate and validateAsync steps as the grid.
 * `onCellEdit` receives {id, row, columnId, value}; the application stores the change.
 */
export function useEditing({columns, getRowId, onCellEdit, onEditError}) {
  const [, render] = useReducer(count => count + 1, 0), active = useRef(null), latest = useRef(null);
  latest.current = {columns, onCellEdit, onEditError};
  const stop = useCallback(silent => {
    const current = active.current;
    active.current = null;
    current?.session.abort(true);
    if (!silent) render();
  }, []);
  useEffect(() => () => active.current?.session.abort(true), []);
  const startEdit = (row, columnId) => {
    const column = latest.current.columns.find(item => item.id === columnId);
    if (!column) throw new Error(`Unknown column ID: ${columnId}`);
    // Replacing an edit that is still validating would silently discard its value.
    if (!latest.current.onCellEdit || !canEdit(column, row) || active.current?.session.pending) return false;
    const id = getRowId(row), edit = {id, columnId, column};
    edit.session = createEditSession({value: valueOf(row, column), onUpdate: () => {if (active.current === edit) render();},
      getContext: () => ({row, column, onError: latest.current.onEditError, onCommit: value => {
        latest.current.onCellEdit({id, row, columnId, value});
        if (active.current === edit) {active.current = null; render();}
      }})});
    active.current = edit; render();
    return true;
  };
  const edit = active.current, session = edit?.session;
  const cancel = () => {session?.cancel(); stop();};
  return {
    editing: edit ? {id: edit.id, columnId: edit.columnId} : null,
    draft: session?.draft, error: session?.error ?? '', validating: session?.validating ?? false,
    isEditing: (id, columnId) => !!edit && edit.id === id && edit.columnId === columnId,
    startEdit, setDraft: value => session?.change(value), commit: () => session?.commit(), cancel,
    /** Props for an <input> or <select>: value, focus, Enter to save and Escape to cancel. */
    getInputProps: () => {
      if (!edit) return {};
      const {column} = edit, checkbox = column.editor === 'checkbox', select = column.editor === 'select';
      return {autoFocus: true, 'aria-label': column.header ?? column.id, 'aria-invalid': !!session.error, 'aria-busy': session.validating || undefined,
        ...(!select && {type: column.editor ?? 'text'}), ...(checkbox ? {checked: session.draft} : {value: session.draft}),
        onChange: event => session.change(checkbox ? event.target.checked : event.target.value),
        onBlur: () => session.commit(),
        onKeyDown: event => {
          if (event.key === 'Enter') {event.preventDefault(); session.commit();}
          else if (event.key === 'Escape') {event.stopPropagation(); cancel();}
        }};
    },
  };
}
