/** Stands in for a table whose code is still loading. It has the table's shape, so the page does not jump. */
export default function GridSkeleton({ label, rows = 5 }: { label: string; rows?: number }) {
  return <div className="skeleton" role="status"><span className="visually-hidden">{label}</span>
    {Array.from({ length: rows + 1 }, (_, row) => <span className="skeleton-row" key={row} aria-hidden="true"><i /><i /><i /><i /></span>)}
  </div>;
}
