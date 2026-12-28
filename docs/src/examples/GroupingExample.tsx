import { useState } from 'react';
import { DataGrid, type Aggregation, type GridState } from '@tablio/react';
import '@tablio/react/style.css';
import { employees, getRowId } from './data';
import { columns } from './columns';

const aggregations: Record<string, Aggregation> = { salary: 'sum' };
// Where users start. They can change both from the grid.
const initialState: Partial<GridState> = { groupBy: ['department'], aggregations };

export default function GroupingExample() {
  const [expanded, setExpanded] = useState<ReadonlySet<string | number> | 'all'>(new Set());
  return <>
    <div className="demo-controls">
      <span>Drag a header to the bar to group by it, or right-click a header.</span>
      <button className="button subtle push-right" onClick={() => setExpanded('all')}>Expand all</button>
      <button className="button subtle" onClick={() => setExpanded(new Set())}>Collapse all</button>
    </div>
    <DataGrid rows={employees} columns={columns} getRowId={getRowId}
      enableGrouping initialState={initialState} expandedGroupIds={expanded}
      onExpandedGroupIdsChange={setExpanded} ariaLabel="Employees by department"
      height={520} rowHeight={56} showToolbar />
  </>;
}
