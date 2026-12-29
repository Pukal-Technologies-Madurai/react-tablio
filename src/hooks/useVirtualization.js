'use client';
import {useCallback, useMemo, useRef, useState} from 'react';
import {scrollGeometry, visibleRange} from '../core/window.js';
import {useBrowserLayoutEffect} from '../motion.js';
import {createSizedLayout} from '../row-layout.js';

/**
 * Mounts only the rows near the visible part of a scrolling element. Spread `containerProps` on that element, give it a height,
 * put one child of `totalHeight` inside it, and place each item at its `top`. Keep `getRowHeight` stable.
 */
export function useVirtualization({count, rowHeight = 36, getRowHeight, overscan = 5, initialHeight = 600}) {
  if (!Number.isInteger(count) || count < 0) throw new RangeError('count must be a nonnegative integer');
  if (!Number.isFinite(rowHeight) || rowHeight <= 0) throw new RangeError('rowHeight must be positive');
  const element = useRef(null);
  const [scroll, setScroll] = useState({top: 0, height: initialHeight});
  const layout = useMemo(() => getRowHeight ? createSizedLayout(count, index => {
    const size = getRowHeight(index);
    return Number.isFinite(size) && size > 0 ? size : rowHeight;
  }) : null, [count, rowHeight, getRowHeight]);
  const measure = useCallback(() => {
    const el = element.current;
    // Elements in a hidden tab, or in a test without layout, report no height.
    if (el) setScroll(previous => {
      const next = {top: el.scrollTop, height: el.clientHeight || previous.height};
      return next.top === previous.top && next.height === previous.height ? previous : next;
    });
  }, []);
  const {physicalHeight: totalHeight, scrollScale} = scrollGeometry(count, rowHeight, scroll.height, layout);
  // Fewer rows can leave the last known position past the end until the browser reports a scroll.
  const physicalTop = Math.min(scroll.top, Math.max(0, totalHeight - scroll.height)), logicalTop = physicalTop * scrollScale;
  const {start, end} = visibleRange(count, logicalTop, scroll.height, rowHeight, overscan, layout);
  useBrowserLayoutEffect(() => {
    measure();
    if (typeof ResizeObserver === 'undefined' || !element.current) return;
    const observer = new ResizeObserver(measure);
    observer.observe(element.current);
    return () => observer.disconnect();
  }, [measure, totalHeight]);
  const offset = index => layout ? layout.offset(index) : index * rowHeight, size = index => layout ? layout.height(index) : rowHeight;
  const items = [];
  for (let index = start; index < end; index++) items.push({index, top: offset(index) - logicalTop + physicalTop, height: size(index)});
  /** Scrolls as little as needed to show the row. */
  const scrollToIndex = index => {
    const el = element.current;
    if (!el || !count) return;
    const row = Math.max(0, Math.min(count - 1, Math.floor(index))), top = offset(row), current = el.scrollTop * scrollScale;
    if (top < current) el.scrollTop = top / scrollScale;
    else if (top + size(row) > current + scroll.height) el.scrollTop = (top + size(row) - scroll.height) / scrollScale;
    measure();
  };
  return {items, start, end, totalHeight, scrollToIndex,
    containerProps: {ref: element, onScroll: measure, style: {overflow: 'auto', position: 'relative'}}};
}
