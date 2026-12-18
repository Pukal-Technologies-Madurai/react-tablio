/**
 * Prefix-sum layout for rows of differing heights (detail panels, getRowHeight).
 * Ordinary fixed-height grids never build one and keep their O(1) path.
 * Building is O(n); offset/height are O(1); indexAt is an O(log n) binary search.
 */
export function createSizedLayout(count, sizeAt) {
  const offsets = new Float64Array(count + 1);
  for (let i = 0; i < count; i++) offsets[i + 1] = offsets[i] + sizeAt(i);
  return {
    total: offsets[count],
    offset: index => offsets[index] ?? offsets[count],
    height: index => offsets[index + 1] - offsets[index],
    indexAt: value => {
      let low = 0, high = count;
      while (low < high) {
        const middle = (low + high) >>> 1;
        if (offsets[middle + 1] <= value) low = middle + 1; else high = middle;
      }
      return Math.min(low, count);
    },
  };
}

/** Layout for an entry list where detail entries use detailHeight and every other entry rowHeight. */
export function createRowLayout(entries, rowHeight, detailHeight) {
  return createSizedLayout(entries.length, index => entries[index].type === 'detail' ? detailHeight : rowHeight);
}
