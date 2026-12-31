'use client';
import React from 'react';
const h = React.createElement;

export function renderPagination({grid}) {
  if (!grid.pagination) return null;
  const {changePage, locale, page, pageCount, pageSize, pageSizeOptions, updatePageSize} = grid;
  if (grid.renderPagination) return h('nav', {className: 'pg-pagination', 'aria-label': grid.locale.pagination},
    grid.renderPagination({page, pageCount, pageSize, rowCount: grid.sourceCount, setPage: changePage, setPageSize: updatePageSize}));
  const button = (label, target, disabled) => h('button', {type: 'button', disabled, onClick: () => changePage(target)}, label);
  return h('nav', {className: 'pg-pagination', 'aria-label': grid.locale.pagination},
    pageSizeOptions && h('label', null, locale.pageSize, h('select', {'aria-label': locale.pageSize, value: pageSize, onChange: event => updatePageSize(Number(event.target.value))},
      [...new Set([pageSize, ...pageSizeOptions])].map(value => h('option', {key: value, value}, value)))),
    pageSizeOptions && button(locale.first, 0, page === 0),
    button(locale.previous, page - 1, page === 0),
    h('span', {'aria-live': 'polite'}, locale.pageStatus ? grid.fillTemplate(locale.pageStatus, {page: page + 1, pages: pageCount}) : `${locale.page} ${page + 1} ${locale.of} ${pageCount}`),
    button(locale.next, page + 1, page >= pageCount - 1),
    pageSizeOptions && button(locale.last, pageCount - 1, page >= pageCount - 1));
}
