import {createBlockDatasource} from './block-source.js';
import {copyQuery} from './shared.js';

/**
 * A pivot calculated by the server. `load` receives `pivot` ({rowGroupBy, pivotBy, values}) next to the usual request and
 * answers with `{rows, columns, rowCount}`. `columns` lists every generated column, not only those used by this block.
 */
export function createPivotDatasource({load, rowGroupBy = [], pivotBy, values, query = {}, ...options}) {
  if (typeof load !== 'function') throw new TypeError('load must be a function');
  const checked = pivot => {
    if (!pivot.pivotBy?.length || !pivot.values?.length) throw new Error('Pivot requires pivotBy columns and value aggregations');
    for (const list of [pivot.rowGroupBy, pivot.pivotBy]) if (new Set(list).size !== list.length) throw new Error('Pivot dimensions must be unique');
    return copyQuery({rowGroupBy: pivot.rowGroupBy, pivotBy: pivot.pivotBy, values: pivot.values.map(({columnId, aggregation = 'sum'}) => ({columnId, aggregation}))});
  };
  let pivot = checked({rowGroupBy, pivotBy, values}), currentQuery = copyQuery(query);
  const source = createBlockDatasource({...options, getRowId: row => row.id, query: {pivot, query: currentQuery},
    async load({query: request, ...rest}) {
      const result = await load({...rest, ...request});
      if (!Array.isArray(result?.columns) || result.columns.some(column => typeof column?.id !== 'string' || !Array.isArray(column.pivotValues))) {
        throw new TypeError('load must return {columns} with an id and pivotValues for each generated column');
      }
      return {rows: result.rows, rowCount: result.rowCount, meta: Object.freeze({pivot: request.pivot, columns: result.columns})};
    }});
  return {...source, getPivot: () => copyQuery(pivot),
    /** Changes some or all dimensions and loads the new result. */
    setPivot(next) { pivot = checked({...pivot, ...next}); source.reset({pivot, query: currentQuery}); },
    reset(nextQuery = currentQuery) { const valid = copyQuery(nextQuery); currentQuery = valid; source.reset({pivot, query: valid}); },
  };
}
