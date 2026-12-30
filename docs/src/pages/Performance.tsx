import { Link } from 'react-router-dom';
import { Info } from 'lucide-react';
import CodeBlock from '../components/CodeBlock';
import results from '../../../benchmarks/results/latest.json';
import sizes from '../../../benchmarks/results/bundle-size.json';

type Result = Record<string, any> & { scenario: string; rows: number };
const n = (value: number) => value.toLocaleString('en-US');
const describe: Record<string, (r: Result) => [string, string, string]> = {
  render: r => ['Initial render', `${n(r.rows)} rows`, `${r.ms} ms`],
  sort: r => ['Sort', `${n(r.rows)} rows`, `${r.ms} ms`],
  filter: r => ['Quick search', `${n(r.rows)} rows`, `${r.ms} ms`],
  scroll: r => ['Vertical scroll', `${n(r.rows)} rows`, `${r.fps} FPS`],
  edit: r => ['Cell edit commit', `${n(r.rows)} rows`, `${r.commitMs.p50} ms`],
  live: r => ['Live updates', `${n(r.updatesPerSecond)} updates/s`, `${r.fps} FPS`],
  hscroll: r => ['Wide grid: mount, horizontal scroll', `${n(r.cols)} columns`, `${r.mountMs} ms, ${r.fps} FPS`],
  memory: r => ['JS heap after mount (incl. data)', `${n(r.rows)} rows`, `${r.heapMB} MB`],
  worker: r => ['Sort: main thread vs worker', `${n(r.rows)} rows`, `${r.mainThreadMs} ms (UI blocked) vs ${r.workerMs} ms (UI free)`],
};
const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

export default function Performance() {
  const env = results.environment as Record<string, string | number>;
  return <article>
    <div className="breadcrumb"><Link to="/docs">Documentation</Link><span>/</span><strong>Performance</strong></div>
    <header className="page-heading"><div className="eyebrow">Measured, not claimed</div><h1>Performance</h1>
      <p>Benchmarks of {String(env.package)} in a real browser, with the hardware and the source to run them yourself.</p></header>
    <aside className="info-callout"><Info size={21} /><div><strong>Numbers depend on hardware.</strong>
      <p>These are medians of {String(env.runsPerScenario)} runs on one machine. Run the suite on your own hardware before relying on a number. Comparisons with other grids are not published yet; they need equivalent configurations to be fair.</p></div></aside>
    <section className="doc-section" id="targets"><h2>Targets</h2>
      <table className="props-table"><thead><tr><th>Target</th><th>Measured</th><th>Status</th></tr></thead>
        <tbody>{results.budgets.map(budget => <tr key={budget.label}><td>{budget.label}</td><td>{budget.value}</td><td>{budget.pass ? 'Pass' : 'Over budget'}</td></tr>)}</tbody></table>
    </section>
    <section className="doc-section" id="results"><h2>Results</h2>
      <table className="props-table"><thead><tr><th>Benchmark</th><th>Dataset</th><th>Median</th></tr></thead>
        <tbody>{(results.results as Result[]).map((r, index) => {
          const [name, dataset, value] = describe[r.scenario](r);
          return <tr key={index}><td>{name}</td><td>{dataset}</td><td>{value}</td></tr>;
        })}</tbody></table>
    </section>
    <section className="doc-section" id="bundle"><h2>Bundle size</h2><p>What each entry point adds to an app bundle, minified, with React external.</p>
      <table className="props-table"><thead><tr><th>Import</th><th>Minified</th><th>Gzip</th></tr></thead>
        <tbody>{sizes.results.map(r => <tr key={r.entry}><td><code>{r.entry}</code></td><td>{kb(r.minified)}</td><td>{kb(r.gzip)}</td></tr>)}</tbody></table>
    </section>
    <section className="doc-section" id="environment"><h2>Environment</h2><ul className="prose-list">
      {Object.entries(env).map(([key, value]) => <li key={key}><strong>{key}</strong>: {String(value)}</li>)}
    </ul></section>
    <section className="doc-section" id="reproduce"><h2>Run it yourself</h2>
      <p>The datasets are generated deterministically, so every run uses the same data. The source is in <code>benchmarks/</code>.</p>
      <CodeBlock language="bash" title="Terminal" code={`git clone https://github.com/Pukal-Technologies-Madurai/react-tablio.git
cd react-tablio && npm install && npx playwright install chromium
npm run benchmark:browser   # full suite, about 10 minutes
npm run size                # bundle sizes`} />
    </section>
  </article>;
}
