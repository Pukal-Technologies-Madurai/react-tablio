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

/**
 * Fixed-height rows with a few open detail panels, for lists too long to have an entry per row.
 * `opened` holds the indexes of the rows with a panel, in order. Every step is O(log n) in the number of panels or rows.
 */
export function createSparseLayout(rowCount, opened, rowHeight, detailHeight) {
  const count = rowCount + opened.length;
  /** How many panels are displayed before `index`. Panel k follows its row, at opened[k] + k + 1. */
  const panelsBefore = index => {
    let low = 0, high = opened.length;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (opened[middle] + middle + 1 < index) low = middle + 1; else high = middle;
    }
    return low;
  };
  const isDetail = index => {const k = panelsBefore(index); return k < opened.length && opened[k] + k + 1 === index;};
  const offset = index => {
    const at = Math.min(Math.max(0, index), count), panels = panelsBefore(at);
    return (at - panels) * rowHeight + panels * detailHeight;
  };
  return {
    total: offset(count), offset, isDetail,
    /** The row shown at `index`, or the row a panel belongs to. */
    dataIndex: index => index - panelsBefore(index) - (isDetail(index) ? 1 : 0),
    height: index => isDetail(index) ? detailHeight : rowHeight,
    indexAt: value => {
      let low = 0, high = count;
      while (low < high) {
        const middle = (low + high) >>> 1;
        if (offset(middle + 1) <= value) low = middle + 1; else high = middle;
      }
      return low;
    },
  };
}

/** Layout for an entry list where detail entries use detailHeight and every other entry rowHeight. */
export function createRowLayout(entries, rowHeight, detailHeight) {
  return createSizedLayout(entries.length, index => entries[index].type === 'detail' ? detailHeight : rowHeight);
}
