import { Link } from 'react-router-dom';
import CodeBlock from '../components/CodeBlock';
import { packageName } from '../version';

type Change = { version: string; see: string; todo: string };
const changes: Change[] = [
  { version: '0.5.1', see: 'Columns are wider than before and fill the grid.', todo: 'Nothing, if you like it. fillWidth={false} keeps the exact widths. Columns with a saved width keep it.' },
  { version: '0.5.1', see: 'A right-click on a header opens the menu of the grid.', todo: 'enableColumnMenu={false} brings back the menu of the browser.' },
  { version: '0.5.1', see: 'Pinning is in the header menu and the Columns panel, no longer a list in the toolbar.', todo: 'Change tests that looked for the list.' },
  { version: '0.5.1', see: 'While you drag a header, the other columns make room at once. A drag stays inside its pinned section.', todo: 'Use the header menu to pin. Change tests that simulate a drag.' },
  { version: '0.5.1', see: 'Each header has a second button, sort arrows are icons, and .pg-column-menu holds a button instead of <details>.', todo: 'Check your own CSS and tests for header buttons.' },
  { version: '0.7.0', see: 'An open editor and the selected cells stay when rows change.', todo: 'Remove code that opened them again.' },
  { version: '0.8.0', see: 'Tab in an editor saves and goes to the next cell.', todo: 'Nothing. tabNavigation="exit" lets Tab leave the grid from a cell.' },
  { version: '0.8.0', see: 'On a right-to-left page the grid turns around too.', todo: 'direction="ltr" keeps the old layout.' },
  { version: '0.8.0', see: 'A dragged column, row or fill ends where the pointer is released.', todo: 'Nothing. Before, a fast drag could end one place too early.' },
];

export default function Migration() {
  return <article>
    <div className="breadcrumb"><Link to="/docs">Documentation</Link><span>/</span><strong>Upgrade guide</strong></div>
    <header className="page-heading"><h1>Upgrade from 0.2 to 1.0</h1><p>No import, prop or function has been removed since 0.2, so most projects only need the new version number. Some things look or behave differently. This page lists them all.</p></header>
    <section className="doc-section"><h2>1. Install</h2>
      <CodeBlock compact language="bash" title="Terminal" code={`npm install ${packageName}@latest`} />
      <p>You need React 18 or 19, and Node.js 20 or later for your build. Keep the import of <code>{packageName}/style.css</code>.</p></section>
    <section className="doc-section"><h2>2. Run your type check and tests</h2><p>Types did not become stricter. If something does not compile, please report it: it is a bug.</p></section>
    <section className="doc-section"><h2>3. Look for these changes</h2>
      <div className="props-table-wrap" tabIndex={0} role="region" aria-label="Changes since 0.2"><table className="props-table"><thead><tr><th scope="col">Since</th><th scope="col">What you see</th><th scope="col">What to do</th></tr></thead>
        <tbody>{changes.map(change => <tr key={change.see}><th scope="row"><Link to={`/releases/${change.version}`}>{change.version}</Link></th><td>{change.see}</td><td>{change.todo}</td></tr>)}</tbody></table></div></section>
    <section className="doc-section"><h2>4. Saved views</h2><p>Views saved with <code>getState</code> can still be restored. Version 1 views, from before 0.2.0-beta.1, are upgraded by <code>restoreState</code>. If your TypeScript code builds a saved view by hand, give it <code>version: 2</code>.</p></section>
    <section className="doc-section"><h2>Coming from pukal-grid or react-tablio?</h2><p>Both were names of this package before its first release. Replace the name in your imports; everything after it is the same.</p>
      <CodeBlock compact code={`import { DataGrid } from '${packageName}';\nimport '${packageName}/style.css';`} title="New imports" /></section>
    <section className="doc-section" id="promise"><h2>What 1.0 will promise</h2><ul className="prose-list">
      <li><strong>Stable:</strong> every documented import, prop, hook and type. From 1.0 on, they are only removed or changed in a new major version.</li>
      <li><strong>Also stable:</strong> the CSS variables that start with <code>--pg-</code>, and saved views.</li>
      <li><strong>Experimental:</strong> <code>{packageName}/formulas</code>. It can change in any version.</li>
      <li><strong>Not part of the API:</strong> files inside <code>src</code> that have no entry point, HTML structure, and class names.</li></ul></section>
    <section className="doc-section"><h2>How we checked this</h2><p>The tests of every release since 0.2 run against the new version. All that fail are in the table above. The typed examples of those releases compile without a change, and a menu editor written for 0.2 was upgraded without touching its code.</p></section>
  </article>;
}
