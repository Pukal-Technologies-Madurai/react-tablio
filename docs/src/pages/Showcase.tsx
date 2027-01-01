import { Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { Code2, Table2 } from 'lucide-react';
import Glass from '../glass/Glass';
import GridSkeleton from '../components/GridSkeleton';
import CodeBlock from '../components/CodeBlock';
import { reducedMotion, useInView } from '../hooks';
import { categories, loadSource, tableComponents, themedTables, type ThemedTable } from '../showcase/tables';

function TableCard({ table }: { table: ThemedTable }) {
  // Sixteen grids at once would slow the first paint, so each one mounts shortly before it is seen.
  const [ref, near] = useInView<HTMLElement>({ once: true, margin: '500px' });
  const [source, setSource] = useState<string>();
  const [showCode, setShowCode] = useState(false);
  const Table = tableComponents[table.id];
  async function toggle() {
    if (!source) setSource(await loadSource(table.id));
    setShowCode(value => !value);
  }
  return <Glass as="section" className="themed" ref={ref} aria-labelledby={table.id}>
    <header><div><h3 id={table.id}>{table.title}</h3><p>{table.text}</p></div>
      <button className="button secondary" aria-expanded={showCode} onClick={toggle}>{showCode ? <Table2 size={16} /> : <Code2 size={16} />}{showCode ? 'Hide code' : 'View code'}</button></header>
    <div className="themed-stage">{near && <Suspense fallback={<GridSkeleton label="Loading table…" />}><Table /></Suspense>}</div>
    {showCode && source && <CodeBlock code={source} title={`${table.id}.tsx`} />}
    <small>{table.features}</small>
  </Glass>;
}

export default function Showcase() {
  return <article className="showcase">
    <header className="showcase-head"><h1>Tables dressed for the job</h1>
      <p>Every table here is the same component with different colors, fonts and cells. Find one close to your product, open its code and paste it in. Each file works on its own.</p>
      <Glass as="nav" className="chips" aria-label="Table categories">{categories.map(name => (
        <button key={name} onClick={() => { const target = document.getElementById(`category-${name}`); target?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' }); target?.focus({ preventScroll: true }); }}>{name}</button>
      ))}</Glass></header>
    {categories.map(name => <section className="showcase-group" key={name}>
      <h2 id={`category-${name}`} tabIndex={-1}>{name}</h2>
      <div className="themed-grid">{themedTables.filter(table => table.category === name).map(table => <TableCard key={table.id} table={table} />)}</div>
    </section>)}
    <Glass as="aside" className="showcase-end"><p>Want your own colors instead?</p><Link className="button primary" to="/themes">Open the theme builder</Link><Link className="button secondary" to="/theming">Read the color guide</Link></Glass>
  </article>;
}
