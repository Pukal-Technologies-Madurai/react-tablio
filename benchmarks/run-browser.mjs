// Browser benchmarks for @tablio/react.
//   npm run benchmark:browser                 full suite
//   npm run benchmark:browser -- --quick      CI subset with smaller datasets
//   npm run benchmark:browser -- --only=sort  one scenario
// Results: benchmarks/results/latest.json and latest.md. The budgets in budgets.json are checked at the end.
import {build} from 'esbuild';
import {createServer} from 'node:http';
import {mkdir, writeFile, readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import os from 'node:os';
import {chromium} from '@playwright/test';

const args = process.argv.slice(2);
const quick = args.includes('--quick');
const only = args.find(arg => arg.startsWith('--only='))?.slice(7);
const enforce = !args.includes('--no-budgets');
const here = file => fileURLToPath(new URL(file, import.meta.url));

const bundles = await build({
  entryPoints: {fixture: here('./fixture.jsx'), worker: here('../src/worker-entry.js')}, bundle: true, format: 'esm', platform: 'browser',
  write: false, outdir: 'out', minify: true, define: {'process.env.NODE_ENV': '"production"'}, logLevel: 'error',
});
const file = name => bundles.outputFiles.find(output => output.path.endsWith(name)).text;
const assets = {'/fixture.js': [file('fixture.js'), 'text/javascript'], '/fixture.css': [file('fixture.css'), 'text/css'], '/worker.js': [file('worker.js'), 'text/javascript']};
const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>loading</title><link rel="stylesheet" href="/fixture.css">'
  + '<style>body{margin:0;font:14px system-ui}#root{width:1200px}</style></head><body><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>';
const server = createServer((request, response) => {
  const [body, type] = assets[new URL(request.url, 'http://x').pathname] ?? [html, 'text/html'];
  response.setHeader('Content-Type', type); response.end(body);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}/`;

const full = [
  ...[1_000, 10_000, 100_000].map(rows => ({scenario: 'render', rows})),
  ...[10_000, 100_000, 1_000_000].map(rows => ({scenario: 'sort', rows})),
  ...[10_000, 100_000, 1_000_000].map(rows => ({scenario: 'filter', rows})),
  ...[100_000, 1_000_000].map(rows => ({scenario: 'scroll', rows})),
  {scenario: 'edit', rows: 100_000},
  ...[100, 1_000, 10_000].map(rate => ({scenario: 'live', rows: 10_000, rate})),
  ...[100, 500, 1_000].map(cols => ({scenario: 'hscroll', rows: 1_000, cols})),
  {scenario: 'memory', rows: 100_000},
  ...[100_000, 1_000_000].map(rows => ({scenario: 'worker', rows})),
];
const ci = [
  {scenario: 'render', rows: 10_000}, {scenario: 'sort', rows: 100_000}, {scenario: 'filter', rows: 100_000},
  {scenario: 'scroll', rows: 100_000}, {scenario: 'edit', rows: 100_000}, {scenario: 'live', rows: 10_000, rate: 1_000},
  {scenario: 'hscroll', rows: 1_000, cols: 500}, {scenario: 'memory', rows: 100_000},
];
const plan = (quick ? ci : full).filter(item => !only || item.scenario === only);
const runs = quick ? 3 : 5;

const browser = await chromium.launch({args: ['--js-flags=--expose-gc', '--enable-precise-memory-info']});
const browserVersion = browser.version();
const results = [];
for (const item of plan) {
  const samples = [];
  for (let run = 0; run < (item.scenario === 'memory' ? 1 : runs); run++) {
    const page = await browser.newPage({viewport: {width: 1280, height: 800}});
    const query = new URLSearchParams(Object.entries(item).filter(([key]) => key !== 'scenario').map(([k, v]) => [k, String(v)]));
    query.set('scenario', item.scenario);
    await page.goto(`${base}?${query}`);
    await page.waitForFunction(() => document.title === 'ready');
    let heapBefore;
    const cdp = item.scenario === 'memory' ? await page.context().newCDPSession(page) : null;
    if (cdp) {await cdp.send('HeapProfiler.collectGarbage'); heapBefore = (await cdp.send('Runtime.getHeapUsage')).usedSize;}
    const result = await page.evaluate(() => window.tablioBench.run());
    if (cdp) {
      await cdp.send('HeapProfiler.collectGarbage');
      const after = (await cdp.send('Runtime.getHeapUsage')).usedSize;
      Object.assign(result, {heapMB: +((after - heapBefore) / 1048576).toFixed(1), totalHeapMB: +(after / 1048576).toFixed(1)});
      result.ms = result.heapMB;
    }
    samples.push(result);
    await page.close();
  }
  // Report the median run by the headline metric.
  const median = [...samples].sort((a, b) => a.ms - b.ms)[Math.floor(samples.length / 2)];
  const entry = {...item, runs: samples.length, ...median, spread: samples.length > 1 ? [Math.min(...samples.map(s => s.ms)), Math.max(...samples.map(s => s.ms))] : undefined};
  results.push(entry);
  console.log(JSON.stringify(entry));
}
await browser.close();
server.close();

const pkg = JSON.parse(await readFile(here('../package.json'), 'utf8'));
const environment = {
  package: `${pkg.name}@${pkg.version}`, date: new Date().toISOString(), mode: quick ? 'quick' : 'full', runsPerScenario: runs,
  browser: `Chromium ${browserVersion} (headless, Playwright)`, node: process.version,
  os: `${os.type()} ${os.release()} ${os.arch()}`, cpu: `${os.cpus()[0]?.model.trim()} × ${os.cpus().length}`,
  memoryGB: +(os.totalmem() / 2 ** 30).toFixed(1), viewport: '1280×800, grid 1200×600', build: 'esbuild, minified, React production',
};

const labels = {
  render: r => [`Initial render`, `${r.rows.toLocaleString('en-US')} rows`, `${r.ms} ms`],
  sort: r => [`Sort`, `${r.rows.toLocaleString('en-US')} rows`, `${r.ms} ms`],
  filter: r => [`Filter (quick search)`, `${r.rows.toLocaleString('en-US')} rows`, `${r.ms} ms`],
  scroll: r => [`Vertical scroll`, `${r.rows.toLocaleString('en-US')} rows`, `${r.fps} FPS (p95 frame ${r.frameMs.p95} ms)`],
  edit: r => [`Cell edit commit`, `${r.rows.toLocaleString('en-US')} rows`, `${r.commitMs.p50} ms (open ${r.openMs.p50} ms)`],
  live: r => [`Live updates`, `${r.updatesPerSecond.toLocaleString('en-US')} updates/s`, `${r.fps} FPS (p95 commit ${r.commitMs.p95} ms)`],
  hscroll: r => [`Columns: mount + horizontal scroll`, `${r.cols} columns`, `${r.mountMs} ms, ${r.fps} FPS`],
  memory: r => [`Heap after mount`, `${r.rows.toLocaleString('en-US')} rows`, `+${r.heapMB} MB (total ${r.totalHeapMB} MB)`],
  worker: r => [`Sort: main thread vs worker`, `${r.rows.toLocaleString('en-US')} rows`, `main ${r.mainThreadMs} ms blocks ${r.mainThreadLongestFrameMs} ms · worker ${r.workerMs} ms, longest frame ${r.workerLongestFrameMs} ms`],
};
const table = ['| Benchmark | Dataset | Result (median) |', '|---|---|---|', ...results.map(r => `| ${labels[r.scenario](r).join(' | ')} |`)].join('\n');

const budgets = JSON.parse(await readFile(here('./budgets.json'), 'utf8')).budgets;
const checks = [];
for (const budget of budgets) {
  const result = results.find(r => r.scenario === budget.scenario && (budget.rows == null || r.rows === budget.rows));
  if (!result) continue;
  const value = budget.metric.split('.').reduce((value, key) => value?.[key], result);
  const pass = budget.min != null ? value >= budget.min : value <= budget.max;
  checks.push({...budget, value, pass});
}
const budgetTable = checks.length ? ['', '| Target | Measured | Status |', '|---|---|---|',
  ...checks.map(c => `| ${c.label} | ${c.value} | ${c.pass ? 'Pass' : 'Over budget'} |`)].join('\n') : '';

const markdown = `## Environment\n\n${Object.entries(environment).map(([k, v]) => `- **${k}**: ${v}`).join('\n')}\n\n## Results\n\n${table}\n${budgetTable}\n`;
await mkdir(here('./results'), {recursive: true});
const name = quick ? 'quick' : 'latest';
await writeFile(here(`./results/${name}.json`), JSON.stringify({environment, results, budgets: checks}, null, 2) + '\n');
await writeFile(here(`./results/${name}.md`), markdown);
console.log('\n' + markdown);
if (enforce && checks.some(c => !c.pass)) {
  console.error('Performance budget exceeded:\n' + checks.filter(c => !c.pass).map(c => `- ${c.label}: ${c.value}`).join('\n'));
  process.exitCode = 1;
}
