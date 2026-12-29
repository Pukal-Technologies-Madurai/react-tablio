/** Fixed-height window. Only visible rows plus overscan are mounted. */
export function windowRange(count, offset, viewport, size, overscan = 4) {
  if (![count, offset, viewport, size, overscan].every(Number.isFinite) || size <= 0 || count < 0 || viewport < 0 || overscan < 0) throw new RangeError('Invalid window geometry');
  const start = Math.max(0, Math.min(count, Math.floor(Math.max(0, offset) / size) - Math.floor(overscan)));
  return {start, end: Math.max(start, Math.min(count, Math.ceil((Math.max(0, offset) + viewport) / size) + Math.floor(overscan)))};
}

/** Browsers clip taller elements, so longer lists scroll in larger steps instead. */
const MAX_HEIGHT = 8_000_000;

/**
 * Which rows to mount, and how far the scrollbar has to stretch. `layout` comes from createSizedLayout when heights differ.
 * `scrollTop` is a logical offset: the scrollbar's own position multiplied by `scrollScale`.
 */
export function scrollGeometry(count, rowHeight, viewport, layout) {
  const logicalHeight = layout?.total ?? count * rowHeight, physicalHeight = Math.min(logicalHeight, MAX_HEIGHT);
  return {physicalHeight, scrollScale: Math.max(1, (logicalHeight - viewport) / Math.max(1, physicalHeight - viewport))};
}
export function visibleRange(count, scrollTop, viewport, rowHeight, overscan, layout) {
  if (!layout) return windowRange(count, scrollTop, viewport, rowHeight, overscan);
  return {start: Math.max(0, layout.indexAt(scrollTop) - Math.floor(overscan)),
    end: Math.min(count, layout.indexAt(scrollTop + viewport) + Math.floor(overscan) + 1)};
}
