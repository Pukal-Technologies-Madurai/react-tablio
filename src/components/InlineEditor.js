'use client';
import React, {useEffect, useRef} from 'react';
import {useEditDraft} from '../hooks/useEditDraft.js';
import {optionList} from '../values.js';
const h = React.createElement;

/** Edits one cell. `component` is an editor from the grid's `editors`; otherwise the column decides. */
export function InlineEditor({row, rowId, column, component, value, onCommit, onCancel, onError, onPendingChange, locale, messageAbove}) {
  const wrapper = useRef(null), focusInside = useRef(false), pressInside = useRef(false), mounted = useRef(false);
  const custom = !!(component || column.renderEditor);
  const session = useEditDraft({value, raw: !!component, row, column, onError, onPendingChange,
    // A blur commit must not pull focus back from wherever the user went.
    // `refocus` is true for the edited cell, or 'next' / 'previous' after Tab.
    onCommit: (next, refocus, delayed) => onCommit(next, !delayed ? refocus
      : (focusInside.current || !!wrapper.current?.contains(document.activeElement)) && (refocus || true))});
  const {draft, error, validating} = session;
  useEffect(() => {mounted.current = true; return () => {mounted.current = false;};}, []);
  const cancel = () => {session.cancel(); onCancel();};
  // React focus events also bubble from portals, so a popup counts as part of its editor.
  // Safari does not focus a clicked button, so a press inside the popup must also count as staying.
  const commitIfLeft = () => setTimeout(() => {
    if (mounted.current && !focusInside.current && !pressInside.current && document.hasFocus()
      && !wrapper.current?.contains(document.activeElement)) session.commit(false);
  }, 0);
  useEffect(() => {
    if (!custom) return;
    const begin = () => {pressInside.current = false;};
    document.addEventListener('pointerdown', begin, true); document.addEventListener('pointerdown', commitIfLeft);
    return () => {document.removeEventListener('pointerdown', begin, true); document.removeEventListener('pointerdown', commitIfLeft);};
  }, []);
  const customProps = custom && {
    onPointerDown: () => {pressInside.current = true;},
    onFocus: () => {focusInside.current = true; pressInside.current = false;},
    onBlur: () => {focusInside.current = false; commitIfLeft();},
    onKeyDown: event => {
      event.stopPropagation(); pressInside.current = false;
      if (event.key === 'Escape' && !event.defaultPrevented) cancel();
    },
    onClick: event => event.stopPropagation(), onDoubleClick: event => event.stopPropagation(), onPaste: event => event.stopPropagation(),
  };
  const label = `${locale.edit} ${column.header ?? column.id}`;
  let editor;
  if (custom) {
    const props = {row, value: draft, onChange: session.change, onCommit: () => session.commit(true), onCancel: cancel, error, validating};
    editor = component ? h(component, {...props, rowId, column, label}) : column.renderEditor(props);
  } else {
    const inputProps = {
      autoFocus: true, 'aria-label': label, 'aria-invalid': !!error, 'aria-busy': validating || undefined,
      onChange: event => session.change(column.editor === 'checkbox' ? event.target.checked : event.target.value),
      onBlur: () => session.commit(false),
      onKeyDown: event => {
        event.stopPropagation();
        if (event.key === 'Enter') {event.preventDefault(); session.commit(true);}
        if (event.key === 'Tab' && !event.ctrlKey && !event.metaKey && !event.altKey) {event.preventDefault(); session.commit(event.shiftKey ? 'previous' : 'next');}
        if (event.key === 'Escape') cancel();
      },
    };
    editor = column.editor === 'select' ? h('select', {...inputProps, value: draft}, optionList(column.editorOptions).map(option =>
      h('option', {key: option.key, value: option.key}, option.label)))
      : h('input', {...inputProps, type: column.editor ?? 'text', ...(column.editor === 'checkbox' ? {checked: draft} : {value: draft})});
  }
  return h('div', {...customProps, ref: wrapper, className: `pg-editor${messageAbove ? ' pg-message-above' : ''}`}, editor,
    validating && h('span', {role: 'status', className: 'pg-edit-status'}, locale.validating),
    error && h('span', {role: 'alert', className: 'pg-edit-error'}, error));
}
