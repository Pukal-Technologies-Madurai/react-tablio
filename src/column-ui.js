import React, {useRef, useState} from 'react';
import {Popup} from './popup.js';
import {trackPointer} from './drag.js';
import {slide, useBrowserLayoutEffect} from './motion.js';
const h = React.createElement;
const PATHS = {
  up: 'M8 13V3M4 7l4-4 4 4', down: 'M8 3v10M4 9l4 4 4-4', clear: 'M4 4l8 8M12 4l-8 8',
  pinLeft: 'M3 3v10M13 8H6M9 5L6 8l3 3', pinRight: 'M13 3v10M3 8h7M7 5l3 3-3 3',
  left: 'M13 8H3M7 4L3 8l4 4', right: 'M3 8h10M9 4l4 4-4 4', group: 'M3 4h10M6 8h7M6 12h7',
  sum: 'M12 4V3H4l4 5-4 5h8v-1', size: 'M2 4v8M14 4v8M5 8h6M6.5 6L5 8l1.5 2M9.5 6L11 8l-1.5 2',
  hide: 'M2 8s2-4 6-4 6 4 6 4-2 4-6 4-6-4-6-4zM3 13L13 3', columns: 'M3 3h10v10H3zM8 3v10',
  dots: 'M8 3.5v.01M8 8v.01M8 12.5v.01', grip: 'M6 4v.01M10 4v.01M6 8v.01M10 8v.01M6 12v.01M10 12v.01', next: 'M6 4l4 4-4 4', check: 'M3 8.5l3 3 7-7',
};
const BOLD = new Set(['dots', 'grip']);
export const Icon = ({name, className = ''}) => h('svg', {className: `pg-icon ${className}`, viewBox: '0 0 16 16', width: 16, height: 16, fill: 'none', stroke: 'currentColor',
  strokeWidth: BOLD.has(name) ? 2.2 : 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false}, h('path', {d: PATHS[name]}));

/** `items` holds {key, label, icon, checked, disabled, onSelect | items} entries; null draws a separator. */
export function ColumnMenu({open, anchor, token, label, items, backLabel, rtl, onClose}) {
  const [page, setPage] = useState({token, key: null});
  const parent = page.token === token ? items.find(item => item && item.key === page.key) : null;
  // Drop separators that would open, close or double up in the list.
  const shown = (parent ? [{key: 'back', label: backLabel, icon: rtl ? 'right' : 'left', onSelect: () => setPage({token, key: null}), stay: true}, null, ...parent.items] : items)
    .filter((item, index, list) => item || (index && list[index - 1] && list.slice(index).some(Boolean)));
  const onKeyDown = event => {
    const entries = [...event.currentTarget.querySelectorAll('[role^=menuitem]')], at = entries.indexOf(document.activeElement);
    const step = {ArrowDown: at + 1, ArrowUp: at < 0 ? -1 : at - 1, Home: 0, End: -1}[event.key];
    let next;
    if (step !== undefined) next = entries.at(step % entries.length);
    else if (event.key === (rtl ? 'ArrowLeft' : 'ArrowRight') && document.activeElement?.getAttribute('aria-haspopup')) document.activeElement.click();
    else if (event.key === (rtl ? 'ArrowRight' : 'ArrowLeft') && parent) setPage({token, key: null});
    else if (event.key === 'Tab') onClose(true);
    else if (event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      next = [...entries.slice(at + 1), ...entries.slice(0, at + 1)].find(entry => entry.textContent.toLowerCase().startsWith(event.key.toLowerCase()));
    } else return;
    event.preventDefault(); next?.focus();
  };
  return h(Popup, {open, anchor, token: `${token}:${parent?.key ?? ''}`, onClose, className: 'pg-menu', role: 'menu', 'aria-label': label, onKeyDown,
    onContextMenu: event => event.preventDefault()},
  shown.map((item, index) => item === null ? h('div', {key: `separator:${index}`, role: 'separator', className: 'pg-menu-separator'})
    : h('button', {key: item.key, type: 'button', tabIndex: -1, 'data-pg-autofocus': index === 0 || undefined,
      role: item.checked === undefined ? 'menuitem' : 'menuitemcheckbox', 'aria-checked': item.checked,
      'aria-disabled': item.disabled || undefined, 'aria-haspopup': item.items ? 'menu' : undefined,
      onPointerMove: event => event.currentTarget.focus({preventScroll: true}),
      onClick: () => {
        if (item.disabled) return;
        if (item.items) {setPage({token, key: item.key}); return;}
        item.onSelect();
        if (!item.stay) onClose(true);
      }}, h(Icon, {name: item.icon ?? 'check', className: item.icon || item.checked ? '' : 'pg-icon-empty'}), h('span', null, item.label),
    item.items ? h(Icon, {name: 'next', className: 'pg-menu-end pg-flip'}) : item.checked && item.icon && h(Icon, {name: 'check', className: 'pg-menu-end'}))));
}

/** Lists every column in display order. Rows share one height, so a drag can be resolved from its position. */
export function ColumnPanel({open, anchor, onClose, columns, locale, rtl, onHide, onPin, onMove, onRestore, children}) {
  const list = useRef(null), order = useRef(null), latest = useRef(null), stop = useRef(null);
  const [dragging, setDragging] = useState(null);
  latest.current = {columns, onMove, onRestore};
  const ids = columns.map(column => column.id);
  useBrowserLayoutEffect(() => {
    const previous = order.current, rows = [...list.current?.children ?? []];
    order.current = rows.length ? ids : null;
    if (previous && rows.length) slide(rows.map((element, index) => ({element,
      dy: previous.includes(ids[index]) ? (previous.indexOf(ids[index]) - index) * element.offsetHeight : 0})));
  }, [ids.join('\n'), open]);
  useBrowserLayoutEffect(() => () => stop.current?.(), []);
  /** Columns only move within their pinned section; pinning is what changes the section. */
  const move = (id, targetIndex) => {
    const items = latest.current.columns, from = items.findIndex(item => item.id === id), target = items[targetIndex];
    if (!target || target.id === id || target.pinned !== items[from].pinned) return;
    latest.current.onMove(id, target.id, targetIndex > from ? 'after' : 'before');
  };
  const startDrag = (event, id) => {
    if (event.button !== 0) return;
    event.preventDefault(); event.currentTarget.focus();
    const undo = latest.current.onRestore();
    let dropped = false;
    setDragging(id);
    stop.current = trackPointer({pointerId: event.pointerId, viewport: list.current,
      onMove: pointer => {
        const box = list.current.getBoundingClientRect(), size = list.current.firstChild.offsetHeight || 1;
        move(id, Math.max(0, Math.min(latest.current.columns.length - 1, Math.floor((pointer.clientY - box.top + list.current.scrollTop) / size))));
      },
      onDrop: () => {dropped = true;},
      onEnd: () => {stop.current = null; setDragging(null); if (!dropped) undo();}});
  };
  return h(Popup, {open, anchor, token: 'columns', onClose, className: 'pg-column-options', role: 'dialog', 'aria-label': locale.columns},
    h('div', {ref: list, className: 'pg-column-list'}, columns.map(({id, name, hidden, pinned, locked}, index) => h('div', {key: id, className: `pg-column-option${dragging === id ? ' pg-option-dragging' : ''}`},
      h('button', {type: 'button', className: 'pg-option-grip', 'aria-label': `${locale.reorderColumn} ${name}`, title: locale.reorderColumn, 'aria-keyshortcuts': 'ArrowUp ArrowDown',
        onPointerDown: event => startDrag(event, id),
        onKeyDown: event => {
          const step = {ArrowUp: -1, ArrowDown: 1}[event.key];
          if (step) {event.preventDefault(); move(id, index + step);}
        }}, h(Icon, {name: 'grip'})),
      h('label', null, h('input', {type: 'checkbox', className: 'pg-switch', checked: !hidden, disabled: locked, onChange: event => onHide(id, !event.target.checked)}), h('span', null, name)),
      ['left', 'right'].map(side => {
        const icon = (side === 'left') !== !!rtl ? 'pinLeft' : 'pinRight', label = locale[icon];
        return h('button', {key: side, type: 'button', className: 'pg-option-pin', 'aria-pressed': pinned === side, title: label, 'aria-label': `${label}: ${name}`,
          onClick: () => onPin(id, pinned === side ? null : side)}, h(Icon, {name: icon}));
      })))),
    h('div', {className: 'pg-column-actions'}, children));
}
