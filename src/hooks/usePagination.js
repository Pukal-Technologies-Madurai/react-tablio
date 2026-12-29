'use client';
import {pageWindow} from '../core/pagination.js';
import {useControlled} from './useControlled.js';

/** Zero-based paging over `rowCount` rows. A page past the end shows the last one. */
export function usePagination({rowCount, page: controlledPage, onPageChange, initialPage = 0, pageSize: controlledSize, onPageSizeChange, initialPageSize = 25} = {}) {
  const [requested, setRequested] = useControlled(controlledPage, initialPage, onPageChange);
  const [pageSize, setSize] = useControlled(controlledSize, initialPageSize, onPageSizeChange);
  if (!Number.isInteger(pageSize) || pageSize < 1) throw new RangeError('pageSize must be a positive integer');
  const {page, pageCount, start, end} = pageWindow(rowCount, requested, pageSize);
  const setPage = next => setRequested(Math.max(0, Math.min(Math.floor(next), pageCount - 1)));
  return {page, pageSize, pageCount, start, end, rowCount, setPage, canPrevious: page > 0, canNext: page < pageCount - 1,
    previousPage: () => setPage(page - 1), nextPage: () => setPage(page + 1),
    setPageSize: size => {setSize(size); setRequested(0);}};
}
