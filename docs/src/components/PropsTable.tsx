import type { PropRow } from '../examples/registry';

export default function PropsTable({ rows, head = ['Prop / option', 'Type'] }: { rows: PropRow[]; head?: [string, string] }) {
  return <div className="props-table-wrap"><table className="props-table">
    <thead><tr><th scope="col">{head[0]}</th><th scope="col">{head[1]}</th><th scope="col">Description</th></tr></thead>
    <tbody>{rows.map(row => <tr key={row.name}><th scope="row"><code>{row.name}</code></th><td><code>{row.type}</code></td><td>{row.description}</td></tr>)}</tbody>
  </table></div>;
}
