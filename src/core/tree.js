import {checkRowId} from './columns.js';

/** Validate all parent chains before linking; orphan and cyclic input fails explicitly. */
export function buildTree(rows, {getRowId, getParentId}) {
  if (typeof getRowId !== 'function' || typeof getParentId !== 'function') throw new TypeError('Tree requires getRowId and getParentId');
  const nodes = new Map(), parents = new Map(), ids = new Set();
  for (const row of rows) {
    const id = getRowId(row); checkRowId(id, ids);
    nodes.set(id, {type: 'tree', id, row, depth: 0, children: []}); parents.set(id, getParentId(row));
  }
  const complete = new Set(), depths = new Map();
  for (const id of nodes.keys()) {
    if (complete.has(id)) continue;
    let current = id;
    const chain = [], visiting = new Set();
    while (current != null && !complete.has(current)) {
      if (!nodes.has(current)) throw new Error(`Unknown parent row ID: ${current}`);
      if (visiting.has(current)) throw new Error(`Tree cycle at row ID: ${current}`);
      visiting.add(current); chain.push(current); current = parents.get(current);
    }
    let depth = current == null ? -1 : depths.get(current);
    for (let i = chain.length - 1; i >= 0; i--) {depth++; depths.set(chain[i], depth); complete.add(chain[i]);}
  }
  const roots = [];
  for (const [id, node] of nodes) {
    node.depth = depths.get(id);
    const parent = parents.get(id);
    if (parent == null) roots.push(node); else nodes.get(parent).children.push(node);
  }
  return roots;
}
export function flattenTree(nodes, expandedIds = new Set()) {
  const result = [], stack = [...nodes].reverse();
  while (stack.length) {
    const node = stack.pop(); result.push(node);
    if (expandedIds === 'all' || expandedIds.has(node.id)) for (let i = node.children.length - 1; i >= 0; i--) stack.push(node.children[i]);
  }
  return result;
}
