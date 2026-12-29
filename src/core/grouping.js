import {accumulate, aggregationSpecs, createAccumulator, finishAccumulator} from './aggregation.js';
import {checkRowId, columnIndex, requireColumn, tupleKey, valueOf} from './columns.js';

/** Build nested groups in one traversal; each row contributes once per group level. */
export function groupRows(rows, columns, {groupBy = [], aggregations = {}, getRowId} = {}) {
  if (typeof getRowId !== 'function') throw new TypeError('groupRows requires getRowId');
  const byId = columnIndex(columns);
  if (new Set(groupBy).size !== groupBy.length) throw new Error('Grouping columns must be unique');
  const groupColumns = groupBy.map(id => requireColumn(byId, id));
  const specs = aggregationSpecs(aggregations, byId), ids = new Set(), roots = [];
  const rootMap = new Map(), internals = new Map();
  for (const row of rows) {
    const id = getRowId(row); checkRowId(id, ids);
    let children = roots, childrenByKey = rootMap;
    const path = [];
    for (let depth = 0; depth < groupColumns.length; depth++) {
      const column = groupColumns[depth], key = valueOf(row, column), localKey = tupleKey([key]);
      path.push(column.id, key);
      let group = childrenByKey.get(localKey);
      if (!group) {
        group = {type: 'group', id: `group:${tupleKey(path)}`, key, columnId: column.id, depth, rowCount: 0, aggregates: {}, children: []};
        children.push(group); childrenByKey.set(localKey, group);
        internals.set(group, {childrenByKey: new Map(), states: createAccumulator(specs)});
      }
      group.rowCount++;
      const internal = internals.get(group);
      accumulate(internal.states, specs, row);
      children = group.children; childrenByKey = internal.childrenByKey;
    }
    children.push({type: 'row', id, depth: groupColumns.length, row});
  }
  for (const [group, internal] of internals) group.aggregates = finishAccumulator(internal.states, specs);
  return roots;
}

/** Preorder flattening uses an explicit stack so deep trees do not overflow. */
export function flattenGroups(nodes, expandedIds = new Set()) {
  const result = [], stack = [...nodes].reverse();
  while (stack.length) {
    const node = stack.pop(); result.push(node);
    if (node.type === 'group' && (expandedIds === 'all' || expandedIds.has(node.id))) {
      for (let i = node.children.length - 1; i >= 0; i--) stack.push(node.children[i]);
    }
  }
  return result;
}
