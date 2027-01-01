import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import CodeBlock from '../components/CodeBlock';
import ColumnHeadline from '../components/ColumnHeadline';
import Glass from '../glass/Glass';
import { useInView } from '../hooks';
import Classifieds from '../landing/Classifieds';
import Listings from '../landing/Listings';
import Markets from '../landing/Markets';
import Sports from '../landing/Sports';
import Wardrobe from '../landing/Wardrobe';
import Weather from '../landing/Weather';
import { categories } from '../navigation';
import { packageName, packageVersion } from '../version';
import { docsVersions } from '../versions';
import { themedTables } from '../showcase/tables';
import results from '../../../benchmarks/results/latest.json';

type Result = { scenario: string; rows?: number; ms?: number; fps?: number; updatesPerSecond?: number };
const measured = results.results as Result[];
const renders = measured.filter(item => item.scenario === 'render') as { rows: number; ms: number }[];
const live = measured.filter(item => item.scenario === 'live').at(-1)!;
const slowest = Math.max(...renders.map(item => item.ms));
const extra = Math.round(renders.at(-1)!.ms - renders[0].ms);
const count = (value: number) => value.toLocaleString('en-US');

const code = `import { DataGrid } from '${packageName}';
import '${packageName}/style.css';

const rows = [
  { id: 1, name: 'Olivia', role: 'Designer' },
  { id: 2, name: 'Phoenix', role: 'Engineer' },
];
const columns = [
  { id: 'name', header: 'Name' },
  { id: 'role', header: 'Role' },
];

export default () => (
  <DataGrid rows={rows} columns={columns}
    getRowId={row => row.id} height={300} />
);`;

/** One page of the paper. Its headline widens like a column when it comes into view. */
function Sheet({ name, topic, title, className = '', children, demo, to, link }: { name: string; topic: string; title: string; className?: string; children: ReactNode; demo: ReactNode; to: string; link: string }) {
  const [ref, seen] = useInView<HTMLElement>({ once: true, margin: '-12% 0px' });
  return <Glass as="section" ref={ref} className={`sheet ${className} ${seen ? 'is-seen' : ''}`} aria-label={title}>
    <p className="running-head"><strong>{name}</strong><span>{topic}</span></p>
    <div className="sheet-body"><div className="story"><h2 data-text={title}><span>{title}</span></h2>{children}<Link className="story-link" to={to}>{link}<ArrowRight size={16} /></Link></div>{demo}</div>
  </Glass>;
}

export default function Landing() {
  return <article className="paper">
    <p className="edition"><Link to={`/releases/${packageVersion}`}><strong>Version {packageVersion}</strong> {docsVersions[0].title}</Link><span>React 18 and 19</span><span>TypeScript included</span><span>Free, MIT licensed</span></p>
    <ColumnHeadline />
    <Glass className="lead">
      <p>React Tablio is a free data grid for React. It sorts, filters, groups, edits and exports, and it takes on the look of your product. This paper is printed with it: every table below is live.</p>
      <div className="lead-actions"><div><Link className="button primary" to="/getting-started">Get started</Link><Link className="button secondary" to="/showcase">See themed tables</Link></div>
        <CodeBlock compact language="bash" title="Terminal" code={`npm install ${packageName}`} /></div>
    </Glass>

    <Sheet name="Markets" topic="Live updates" title="Prices move. Your place on the page doesn't." className="wide" to="/performance" link="See the benchmarks" demo={<Markets />}>
      <p>Rows change in place while people sort, scroll or select. In our benchmark the grid took {count(live.updatesPerSecond!)} updates a second and still ran at {live.fps} frames a second.</p>
    </Sheet>
    <div className="facing-pages">
      <Sheet name="Sports" topic="Sorting" title="Put the league in any order" to="/examples/basic" link="Try sorting" demo={<Sports />}><p>Click a header to sort, and hold Shift to sort by a second column.</p></Sheet>
      <Sheet name="Weather" topic="Conditional colors" title="Spot the heat at a glance" to="/examples/conditional-formatting" link="Color your cells" demo={<Weather />}><p>Color cells by rule or on a scale. Text switches between dark and light so it stays readable.</p></Sheet>
    </div>
    <Sheet name="Listings" topic="Grouping" title="Tonight, sorted by channel or by kind" className="wide flip" to="/examples/grouping" link="Group your rows" demo={<Listings />}>
      <p>Drag any header onto the bar above the table and the rows gather under it, with totals. Your users can do this themselves. There is nothing to build.</p>
    </Sheet>
    <Sheet name="Classifieds" topic="Editing" title="Catch the typo before it prints" className="wide" to="/examples/editing" link="Make cells editable" demo={<Classifieds />}>
      <p>Double-click “Bycicle” and fix it. Then try a price of 0: the grid explains the problem and waits. Undo takes back anything.</p>
    </Sheet>
    <Sheet name="Science" topic="Performance" title={`A hundred times the rows, ${extra} ms more`} className="wide flip" to="/examples/million-rows" link="Scroll a million rows" demo={
      <figure className="speed"><figcaption>Time to first render, in milliseconds. Shorter is better.</figcaption><dl>{renders.map(item => <div key={item.rows}><dt>{count(item.rows)} rows</dt><dd><i style={{ width: `${item.ms / slowest * 100}%` }} /><span>{Math.round(item.ms)}</span></dd></div>)}</dl></figure>}>
      <p>Only the rows on screen are drawn, so size hardly matters. Measured in {String(results.environment.browser).split(' (')[0]} on one desktop PC. The page of results has the hardware and the steps to repeat it.</p>
    </Sheet>
    <Sheet name="Style" topic="Themes" title="One grid, dressed for the occasion" className="wide wardrobe-sheet" to="/showcase" link={`Browse all ${themedTables.length} themed tables`} demo={<Wardrobe />}>
      <p>A boardroom, a stadium and an arcade can share one component. Pick a look here, then copy its code.</p>
    </Sheet>
    <Glass as="section" className="sheet wide start-sheet is-seen" aria-label="Set your first table">
      <div className="sheet-body"><div className="story"><h2 data-text="Set your first table"><span>Set your first table</span></h2><p>Copy this into a React app. Then choose where to go next.</p>
        <ul className="contents">{categories.slice(0, 6).map(category => <li key={category.id}><Link to={category.pages[0].to}><strong>{category.title}</strong><span>{category.text}</span></Link></li>)}</ul>
        <Link className="button primary" to="/docs">Open the documentation</Link></div>
        <CodeBlock code={code} title="People.jsx" /></div>
    </Glass>
  </article>;
}
