'use client';
import React, {useEffect, useRef} from 'react';
import {optionList} from '../values.js';
const h = React.createElement;

export function SelectionCheckbox({mixed, ...props}) {
  const ref = useRef(null);
  useEffect(() => {if (ref.current) ref.current.indeterminate = !!mixed;}, [mixed]);
  return h('input', {...props, ref, type: 'checkbox', 'aria-checked': mixed ? 'mixed' : props.checked});
}

export function ColumnFilter({column, value, onChange, locale}) {
  if (column.filterable === false || column.internal) return null;
  const common = {'aria-label': `${locale.filter} ${column.header ?? column.id}`, value: value ?? '',
    onChange: event => onChange(event.target.value), onKeyDown: event => event.stopPropagation()};
  if (column.filterType === 'select') return h('select', common,
    h('option', {value: ''}, locale.all),
    optionList(column.filterOptions).map(option => h('option', {key: option.key, value: option.key}, option.label)));
  return h('input', {...common, type: ['number', 'date'].includes(column.filterType) ? column.filterType : 'search'});
}
