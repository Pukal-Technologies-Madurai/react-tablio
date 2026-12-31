import React, {useEffect, useRef, useState} from 'react';
import {optionList} from './values.js';
import {colorStyle} from './colors.js';
const h = React.createElement;

export const defaultFilterLocale = Object.freeze({
  label: 'Filter conditions', group: 'Condition group', match: 'Match', all: 'all of these', any: 'any of these', none: 'none of these', notAll: 'not all of these',
  column: 'Column', operator: 'Operator', value: 'Value', from: 'From', to: 'To', values: 'Values',
  addRule: 'Add condition', addGroup: 'Add group', remove: 'Remove condition', removeGroup: 'Remove group', clear: 'Clear all',
  incomplete: 'Incomplete, not applied', invalidRange: 'The end must not be before the start', empty: 'No conditions. All rows are shown.',
  contains: 'contains', notContains: 'does not contain', startsWith: 'starts with', endsWith: 'ends with',
  equals: 'equals', notEqual: 'does not equal', lessThan: 'less than', lessThanOrEqual: 'at most', greaterThan: 'greater than', greaterThanOrEqual: 'at least',
  before: 'before', onOrBefore: 'on or before', after: 'after', onOrAfter: 'on or after', between: 'between',
  in: 'is any of', notIn: 'is none of', blank: 'is empty', notBlank: 'is not empty',
});
const comparisons = ['equals', 'notEqual', 'lessThan', 'lessThanOrEqual', 'greaterThan', 'greaterThanOrEqual', 'between'];
const operators = {
  text: ['contains', 'notContains', 'equals', 'notEqual', 'startsWith', 'endsWith'],
  number: comparisons, date: comparisons, set: ['in', 'notIn'],
};
const dateLabels = {lessThan: 'before', lessThanOrEqual: 'onOrBefore', greaterThan: 'after', greaterThanOrEqual: 'onOrAfter'};
const isBlankTest = operator => operator === 'blank' || operator === 'notBlank';
const typeOf = column => column.filterType === 'select' ? 'set' : column.filterType ?? 'text';

let nextKey = 0;
const createKey = () => ++nextKey;
const createGroup = (items = []) => ({key: createKey(), group: true, join: 'and', not: false, items});
const createRule = column => {
  const type = typeOf(column);
  return {key: createKey(), columnId: column.id, type, operator: operators[type][0], value: '', valueTo: '', values: []};
};
const inputDate = value => value instanceof Date ? (Number.isFinite(value.getTime()) ? value.toISOString().slice(0, 10) : '')
  : typeof value === 'number' ? new Date(value).toISOString().slice(0, 10) : String(value ?? '').slice(0, 10);

/** Drafts may be unfinished, so they are kept apart from the always-valid expression. */
function toDraft(expression) {
  if (expression == null) return createGroup();
  if (expression.type === 'and' || expression.type === 'or') return {...createGroup(expression.conditions.map(toDraft)), join: expression.type};
  if (expression.type === 'not') {
    const inner = toDraft(expression.condition);
    return inner.group && !inner.not ? {...inner, not: true} : {...createGroup([inner]), not: true};
  }
  return {value: '', valueTo: '', values: [], ...expression, key: createKey()};
}
const rootDraft = expression => {const draft = toDraft(expression); return draft.group ? draft : createGroup([draft]);};

function bounds(rule) {
  const read = value => rule.type === 'number' ? (String(value).trim() ? Number(value) : NaN)
    : value instanceof Date ? value.getTime() : typeof value === 'number' ? value : Date.parse(value);
  return [read(rule.value), read(rule.valueTo)];
}
/** `null` when complete, otherwise the locale key of the reason. */
function problem(rule) {
  if (isBlankTest(rule.operator)) return null;
  if (rule.type === 'set') return rule.values.length ? null : 'incomplete';
  if (rule.type === 'text') return rule.value === '' ? 'incomplete' : null;
  const [from, to] = bounds(rule);
  if (!Number.isFinite(from) || (rule.operator === 'between' && !Number.isFinite(to))) return 'incomplete';
  return rule.operator === 'between' && to < from ? 'invalidRange' : null;
}
function toExpression(node) {
  if (node.group) {
    const conditions = node.items.map(toExpression).filter(Boolean);
    if (!conditions.length) return null;
    const group = {type: node.join, conditions};
    return node.not ? {type: 'not', condition: group} : group;
  }
  if (problem(node)) return null;
  const {type, columnId, operator} = node, base = {type, columnId, operator};
  if (isBlankTest(operator)) return base;
  if (type === 'set') return {...base, values: node.values};
  if (type === 'text') return {...base, value: node.value, ...(node.caseSensitive && {caseSensitive: true})};
  const convert = value => type === 'number' ? Number(value) : value;
  return {...base, value: convert(node.value), ...(operator === 'between' && {valueTo: convert(node.valueTo)})};
}
const same = (a, b) => a === b || JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const updateNode = (node, key, change) => node.key === key ? change(node)
  : node.group ? {...node, items: node.items.map(item => updateNode(item, key, change)).filter(Boolean)} : node;

/**
 * Edits a filter expression visually. `onChange` receives an expression for the grid's
 * `filterExpression` prop, or null. Unfinished conditions are left out, so it is always valid.
 */
export function FilterBuilder({columns, value, onChange, locale: language, localeText, direction = language?.direction, maxDepth = 3, theme = 'light', colors, className = ''}) {
  const locale = {...defaultFilterLocale, ...language?.filters, ...localeText};
  const filterable = columns.filter(column => column.filterable !== false);
  const [draft, setDraft] = useState(() => rootDraft(value));
  const emitted = useRef(value ?? null), root = useRef(null), focusKey = useRef(null);
  useEffect(() => {
    // Reload only for a change made elsewhere; our own output must not discard unfinished conditions.
    if (value === undefined || same(value, emitted.current)) return;
    emitted.current = value; setDraft(rootDraft(value));
  }, [value]);
  useEffect(() => {
    if (focusKey.current === null) return;
    root.current?.querySelector(`[data-pg-focus="${focusKey.current}"]`)?.focus();
    focusKey.current = null;
  });
  const publish = next => {
    setDraft(next);
    const expression = toExpression(next);
    if (same(expression, emitted.current)) return;
    emitted.current = expression; onChange?.(expression);
  };
  const patch = (key, changes) => publish(updateNode(draft, key, node => ({...node, ...changes})));
  const add = (group, item) => {
    focusKey.current = item.group ? item.items[0].key : item.key;
    publish(updateNode(draft, group.key, node => ({...node, items: [...node.items, item]})));
  };
  const remove = (key, parent) => {focusKey.current = `add-${parent.key}`; publish(updateNode(draft, key, () => null));};
  const option = (id, label) => h('option', {key: id, value: id}, label);

  const renderRule = (rule, parent) => {
    const column = columns.find(item => item.id === rule.columnId), issue = problem(rule), name = column?.header ?? rule.columnId;
    const choices = optionList(column?.filterOptions ?? column?.editorOptions);
    // A saved expression may use a hidden or removed column; keep it visible instead of changing it.
    const listed = filterable.some(item => item.id === rule.columnId);
    const input = (field, label) => h('input', {type: rule.type === 'text' ? 'text' : rule.type, 'aria-label': `${label}: ${name}`, step: rule.type === 'number' ? 'any' : undefined,
      value: rule.type === 'date' ? inputDate(rule[field]) : rule[field], 'aria-invalid': issue === 'invalidRange' || undefined,
      onChange: event => patch(rule.key, {[field]: event.target.value})});
    return h('div', {key: rule.key, className: 'pg-filter-rule', role: 'group', 'aria-label': name},
      h('select', {'aria-label': locale.column, 'data-pg-focus': rule.key, value: rule.columnId, onChange: event => {
        const next = filterable.find(item => item.id === event.target.value);
        // Keep what was typed when the new column has the same type.
        patch(rule.key, typeOf(next) === rule.type && rule.type !== 'set' ? {columnId: next.id} : {...createRule(next), key: rule.key});
      }}, !listed && option(rule.columnId, name), filterable.map(item => option(item.id, item.header ?? item.id))),
      h('select', {'aria-label': `${locale.operator}: ${name}`, value: rule.operator, onChange: event => patch(rule.key, {operator: event.target.value})},
        [...operators[rule.type], 'blank', 'notBlank'].map(id => option(id, locale[(rule.type === 'date' && dateLabels[id]) || id]))),
      isBlankTest(rule.operator) ? null : rule.type === 'set'
        ? h('span', {role: 'group', 'aria-label': `${locale.values}: ${name}`, className: 'pg-filter-values'}, choices.map(choice => h('label', {key: choice.key},
          h('input', {type: 'checkbox', checked: rule.values.some(item => Object.is(item, choice.value)), onChange: event => patch(rule.key, {
            values: event.target.checked ? [...rule.values, choice.value] : rule.values.filter(item => !Object.is(item, choice.value))})}), choice.label)))
        : rule.operator === 'between' ? h(React.Fragment, null, input('value', locale.from), input('valueTo', locale.to)) : input('value', locale.value),
      issue && h('small', {className: 'pg-filter-issue'}, locale[issue]),
      h('button', {type: 'button', className: 'pg-filter-remove', 'aria-label': `${locale.remove}: ${name}`, onClick: () => remove(rule.key, parent)}, '×'));
  };
  const renderGroup = (group, parent, depth) => {
    const mode = group.not ? (group.join === 'or' ? 'none' : 'notAll') : group.join === 'or' ? 'any' : 'all';
    return h('div', {key: group.key, className: 'pg-filter-group', role: 'group', 'aria-label': parent ? locale.group : locale.label},
      h('div', {className: 'pg-filter-actions'},
        h('label', null, locale.match, ' ', h('select', {value: mode, onChange: event => patch(group.key, {
          join: ['any', 'none'].includes(event.target.value) ? 'or' : 'and', not: ['none', 'notAll'].includes(event.target.value)})},
        // "Not all" is rarely wanted, so it is offered only when an expression already uses it.
        ['all', 'any', 'none', ...(mode === 'notAll' ? ['notAll'] : [])].map(id => option(id, locale[id])))),
        h('button', {type: 'button', 'data-pg-focus': `add-${group.key}`, disabled: !filterable.length, onClick: () => add(group, createRule(filterable[0]))}, locale.addRule),
        depth < maxDepth && h('button', {type: 'button', disabled: !filterable.length, onClick: () => add(group, createGroup([createRule(filterable[0])]))}, locale.addGroup),
        parent ? h('button', {type: 'button', onClick: () => remove(group.key, parent)}, locale.removeGroup)
          : group.items.length > 0 && h('button', {type: 'button', onClick: () => {
            const next = createGroup(); focusKey.current = `add-${next.key}`; publish(next);
          }}, locale.clear)),
      group.items.length ? group.items.map(item => item.group ? renderGroup(item, group, depth + 1) : renderRule(item, group))
        : !parent && h('p', {className: 'pg-filter-empty'}, locale.empty));
  };
  return h('div', {ref: root, dir: direction, className: `pg-filter-builder pg-theme-${theme}${className ? ` ${className}` : ''}`, style: colorStyle(colors, theme)}, renderGroup(draft, null, 1));
}
