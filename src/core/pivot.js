import {accumulate, aggregationNames, createAccumulator, finishAccumulator} from './aggregation.js';
import {columnIndex, requireColumn, tupleKey, valueOf} from './columns.js';

/** Pivot result values are keyed by generated column IDs; grouping values remain separate. */
export function pivotRows(rows, columns, {rowGroupBy = [], pivotBy = [], values = []} = {}) {
  const byId = columnIndex(columns);
  if (!pivotBy.length || !values.length) throw new Error('Pivot requires pivotBy columns and value aggregations');
  const groups = rowGroupBy.map(id => requireColumn(byId, id)), pivots = pivotBy.map(id => requireColumn(byId, id));
  for (const list of [rowGroupBy, pivotBy]) if (new Set(list).size !== list.length) throw new Error('Pivot dimensions must be unique');
  const specs = values.map(({columnId, aggregation = 'sum'}) => {
    if (!aggregationNames.has(aggregation)) throw new Error(`Unsupported aggregation: ${aggregation}`);
    return {id: columnId, operation: aggregation, column: requireColumn(byId, columnId)};
  });
  if (new Set(values.map(({columnId, aggregation = 'sum'}) => tupleKey([columnId, aggregation]))).size !== values.length) throw new Error('Duplicate pivot value aggregation');
  const resultRows = new Map(), resultColumns = new Map();
  for (const row of rows) {
    const groupValues = groups.map(column => valueOf(row, column)), pivotValues = pivots.map(column => valueOf(row, column));
    const id = `pivot-row:${tupleKey(groupValues)}`, pivotId = tupleKey(pivotValues);
    let output = resultRows.get(id);
    if (!output) {
      output = {id, groupValues: Object.fromEntries(rowGroupBy.map((key, i) => [key, groupValues[i]])), values: {}, buckets: new Map()};
      resultRows.set(id, output);
    }
    let bucket = output.buckets.get(pivotId);
    if (!bucket) {bucket = createAccumulator(specs); output.buckets.set(pivotId, bucket);}
    accumulate(bucket, specs, row);
    specs.forEach((spec, index) => {
      const columnId = `pivot:${tupleKey([...pivotValues, spec.id, spec.operation])}`;
      if (!resultColumns.has(columnId)) resultColumns.set(columnId, {id: columnId, pivotValues, valueColumnId: spec.id, aggregation: spec.operation, specIndex: index, pivotId});
    });
  }
  const descriptors = [...resultColumns.values()];
  const result = [...resultRows.values()].map(output => {
    // Finishing each specification independently permits several operations on one value column.
    for (const descriptor of descriptors) {
      const states = output.buckets.get(descriptor.pivotId);
      output.values[descriptor.id] = states ? finishAccumulator([states[descriptor.specIndex]], [specs[descriptor.specIndex]])[descriptor.valueColumnId] : null;
    }
    const {buckets, ...row} = output; return row;
  });
  return {columns: descriptors.map(({specIndex, pivotId, ...column}) => column), rows: result};
}
