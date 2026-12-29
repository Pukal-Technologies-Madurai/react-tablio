'use client';
import {useCallback, useRef} from 'react';
import {useControlled} from './useControlled.js';
const NO_SORT = Object.freeze([]);

/** Sort rules, controlled with `sort` and `onSortChange` or kept by the hook. */
export function useSorting({sort: controlled, onSortChange, initialSort = NO_SORT} = {}) {
  const [sort, setSort] = useControlled(controlled, initialSort, onSortChange);
  const latest = useRef(sort);
  latest.current = sort;
  /** Ascending, then descending, then unsorted. `multi` keeps the rules of the other columns. */
  const toggleSort = useCallback((id, {multi = false} = {}) => {
    const current = latest.current, direction = current.find(rule => rule.id === id)?.direction;
    const rules = multi ? current.filter(rule => rule.id !== id) : [];
    if (direction !== 'desc') rules.push({id, direction: direction ? 'desc' : 'asc'});
    setSort(rules);
  }, [setSort]);
  const clearSort = useCallback(id => setSort(id === undefined ? [] : latest.current.filter(rule => rule.id !== id)), [setSort]);
  return {sort, setSort, toggleSort, clearSort, getDirection: id => sort.find(rule => rule.id === id)?.direction ?? null};
}
