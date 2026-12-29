export function paginateRows(rows, {page = 0, pageSize = 100} = {}) {
  if (!Number.isSafeInteger(page) || page < 0 || !Number.isSafeInteger(pageSize) || pageSize <= 0) throw new RangeError('Page and pageSize must be nonnegative/positive integers');
  const pageCount = Math.ceil(rows.length / pageSize), currentPage = Math.min(page, Math.max(0, pageCount - 1)), start = currentPage * pageSize;
  return {rows: rows.slice(start, start + pageSize), page: currentPage, pageSize, pageCount, totalRows: rows.length, start};
}

/** The part of `count` items a page shows. A page past the end shows the last one. */
export function pageWindow(count, page, pageSize) {
  const pageCount = Math.max(1, Math.ceil(count / pageSize)), current = Math.max(0, Math.min(page, pageCount - 1));
  const start = current * pageSize;
  return {page: current, pageCount, start, end: Math.min(count, start + pageSize)};
}
