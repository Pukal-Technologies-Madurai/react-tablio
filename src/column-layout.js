const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const widthOf = (column, width) => clamp(width, column.minWidth ?? 48, column.maxWidth ?? 2000);

/** Places columns side by side and shares spare width among the flexible ones in proportion to their size. */
export function fitColumns(columns, available, isFlexible) {
  const widths = columns.map(column => widthOf(column, column.width ?? 160));
  const base = [...widths], total = widths.reduce((sum, width) => sum + width, 0);
  let spare = Math.floor(available - total), open = spare > 0 ? columns.flatMap((column, index) => isFlexible(column) ? [index] : []) : [];
  // A column that reaches its maxWidth leaves the rest to the others, so this can take several rounds.
  while (spare > 0 && open.length) {
    const sum = open.reduce((value, index) => value + base[index], 0), share = spare;
    let used = 0;
    for (const index of open) {
      // Each column rounds down; what is left over goes to the last ones that can take it.
      const next = widthOf(columns[index], widths[index] + Math.floor(share * base[index] / sum));
      used += next - widths[index]; widths[index] = next;
    }
    spare -= used;
    open = open.filter(index => widths[index] < (columns[index].maxWidth ?? 2000));
    if (used < open.length || spare < open.length) {
      for (const index of open.reverse()) {
        const next = widthOf(columns[index], widths[index] + spare);
        spare -= next - widths[index]; widths[index] = next;
      }
      break;
    }
  }
  let left = 0, pinnedLeft = 0, pinnedRight = 0;
  const items = columns.map((column, index) => {
    const width = widths[index], item = {column, index, left, width, pinOffset: 0, stretched: width !== base[index]};
    left += width;
    if (column.pinned === 'left') {item.pinOffset = pinnedLeft; pinnedLeft += width;}
    return item;
  });
  for (let i = items.length - 1; i >= 0; i--) if (items[i].column.pinned === 'right') {
    items[i].pinOffset = pinnedRight; pinnedRight += items[i].width;
  }
  return {items, ordered: items, width: left, pinnedLeft, pinnedRight};
}

/** Left edge of a column relative to the visible part of the grid. */
export const screenX = (item, {left, width}) => item.column.pinned === 'left' ? item.pinOffset
  : item.column.pinned === 'right' ? width - item.pinOffset - item.width : item.left - left;

const sectionOf = (layout, column) => layout.items.filter(item => !item.column.internal && (item.column.pinned ?? null) === (column.pinned ?? null));

/**
 * Finds where a dragged column belongs when its left edge is at `x`. It is compared with the others as if the
 * dragged one were removed, so the answer does not change while they move out of the way.
 */
export function placeAt(layout, dragged, x, scroll) {
  const section = sectionOf(layout, dragged.column), others = section.filter(item => item !== dragged);
  let edge = screenX(section[0], scroll), index = 0;
  for (const other of others) {
    if (x <= edge + other.width / 2) break;
    edge += other.width; index++;
  }
  const target = others[index ? index - 1 : 0]?.column.id;
  return {index, target, position: index ? 'after' : 'before'};
}

/** The layout with one column moved within its section. Items keep their index, so focus and ranges are unaffected. */
export function arrangeColumns(layout, id, index) {
  const dragged = layout.items.find(item => item.column.id === id);
  if (!dragged) return layout;
  const section = sectionOf(layout, dragged.column), order = section.filter(item => item !== dragged);
  order.splice(index, 0, dragged);
  let left = section[0].left;
  const moved = new Map(order.map(item => {
    const shift = left - item.left, next = {...item, left, pinOffset: item.pinOffset + (item.column.pinned === 'right' ? -shift : item.column.pinned ? shift : 0)};
    left += item.width;
    return [item, next];
  }));
  let position = 0;
  return {...layout, items: layout.items.map(item => moved.get(item) ?? item),
    ordered: layout.items.map(item => moved.has(item) ? moved.get(order[position++]) : item)};
}
