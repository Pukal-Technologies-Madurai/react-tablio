import { Link } from 'react-router-dom';
import { repo } from '../components/SiteHeader';

const names = ['React Tablio', 'TanStack Table', 'AG Grid', 'React Data Grid'];
const rows: [string, string, string, string, string][] = [
  ['What you get', 'A finished grid, or hooks', 'Hooks; you build the table', 'A finished grid', 'A finished grid'],
  ['License', 'MIT', 'MIT', 'MIT Community, paid Enterprise', 'MIT'],
  ['Grouping', 'Included', 'Included; you draw it', 'Enterprise', 'Included'],
  ['Trees and pivots', 'Included', 'Trees as sub-rows; no pivots', 'Enterprise', 'No'],
  ['Rows loaded in blocks', 'Included', 'You build it', 'Included (infinite); groups and trees in Enterprise', 'You build it'],
  ['Sorting in a Web Worker', 'Included', 'You build it', 'No', 'No'],
  ['Charts', 'Small SVG charts', 'No', 'Integrated charts in Enterprise', 'No'],
  ['Excel files', 'Import and export, without styles', 'No', 'Export with styles in Enterprise', 'No'],
  ['Age', 'New, before 1.0', 'Mature', 'Mature', 'Mature'],
];

export default function Comparison() {
  return <article>
    <div className="breadcrumb"><Link to="/docs">Documentation</Link><span>/</span><strong>Comparison</strong></div>
    <header className="page-heading"><h1>How Tablio compares</h1><p>Every grid here is good at something. This page is about what you get and what it costs, not about speed: we have not measured the others.</p></header>
    <div className="coverage-table-wrap" tabIndex={0} role="region" aria-label="Comparison of React grids"><table className="coverage-table comparison"><thead><tr><th scope="col"><span className="visually-hidden">Topic</span></th>{names.map(name => <th scope="col" key={name}>{name}</th>)}</tr></thead>
      <tbody>{rows.map(([topic, ...cells]) => <tr key={topic}><th scope="row">{topic}</th>{cells.map((cell, index) => <td key={names[index]}>{cell}</td>)}</tr>)}</tbody></table></div>
    <p className="after-table">Checked in January 2027. Other projects change, so look at their own documentation before you decide, and <a href={`${repo}/issues`} target="_blank" rel="noreferrer">tell us</a> if something here is wrong.</p>
    <section className="doc-section"><h2>Choose Tablio when</h2><ul className="prose-list">
      <li>You want grouping, pivots, trees and data from a server in one MIT package.</li>
      <li>You want a finished grid now and may need your own markup for some tables later.</li></ul></section>
    <section className="doc-section"><h2>Choose something else when</h2><ul className="prose-list">
      <li><strong>You need years of production use behind it, or paid support.</strong> AG Grid has both.</li>
      <li><strong>You only need logic for a design of your own.</strong> TanStack Table is made for that and works with more frameworks than React.</li>
      <li><strong>You need merged cells, several cell ranges at once, or styled Excel files.</strong> Tablio does not have them; see <Link to="/features">what works and what does not</Link>.</li>
      <li><strong>You need tested screen reader support today.</strong> Our checks are automatic so far. See <Link to="/accessibility">accessibility</Link>.</li></ul></section>
  </article>;
}
