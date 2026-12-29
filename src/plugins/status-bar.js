'use client';
import React from 'react';
import {aggregate} from '../core/aggregation.js';
const h = React.createElement;

const defaultFormat = value => value.toLocaleString(undefined, {maximumFractionDigits: 2});

/** A footer with the row count and, for a selected cell range, its count, sum and average. */
export function statusBar({format = defaultFormat, labels} = {}) {
  const text = {rows: 'Rows', selected: 'Selected', count: 'Count', sum: 'Sum', average: 'Average', ...labels};
  return {
    name: 'status-bar',
    renderFooter({rowCount, selectedIds, getRangeValues}) {
      const values = getRangeValues(), numbers = values.length > 1 ? aggregate(values) : null;
      const item = (label, value) => h('span', {key: label}, `${label}: `, h('strong', null, format(value)));
      return h('div', {className: 'pg-status-bar', role: 'status'}, item(text.rows, rowCount), selectedIds.size > 0 && item(text.selected, selectedIds.size),
        numbers && [item(text.count, values.length), ...(numbers.count ? [item(text.sum, numbers.sum), item(text.average, numbers.mean)] : [])]);
    },
  };
}
