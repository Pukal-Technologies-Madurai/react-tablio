// Benchmark page. The runner opens it once per scenario with ?scenario=...&rows=...&cols=...
// and calls window.tablioBench.run(). Every measurement waits for two animation frames,
// so it covers React commit, layout and the paint that follows.
import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {DataGrid, buildRowModel} from '../src/index.js';
import {createGridWorker} from '../src/worker.js';
import '../src/style.css';

const params = new URLSearchParams(location.search);
const scenario = params.get('scenario') ?? 'render';
const rowCount = Number(params.get('rows') ?? 10000);
const columnCount = Number(params.get('cols') ?? 8);
const rate = Number(params.get('rate') ?? 1000);

// Deterministic data: the same dataset on every run and every machine.
function makeRows(count, cols) {
  const rows = new Array(count);
  for (let id = 0; id < count; id++) {
    const row = {id, name: `Row ${id}`, value: (id * 7919) % 100000, group: `G${id % 10}`};
    for (let c = 4; c < cols; c++) row[`c${c}`] = (id * (c + 1)) % 997;
    rows[id] = row;
  }
  return rows;
}
function makeColumns(cols) {
  const base = [{id: 'name', header: 'Name', width: 160}, {id: 'value', header: 'Value', width: 120, editable: true, editor: 'number'},
    {id: 'group', header: 'Group', width: 100}, {id: 'id', header: 'ID', width: 90}];
  const columns = base.slice(0, Math.min(cols, 4));
  for (let c = 4; c < cols; c++) columns.push({id: `c${c}`, header: `C${c}`, width: 100});
  return columns;
}
const getRowId = row => row.id;
const frames = (n = 2) => new Promise(resolve => {const step = () => (--n <= 0 ? resolve() : requestAnimationFrame(step)); requestAnimationFrame(step);});
const scroller = () => document.querySelector('.sg-viewport');
const summary = values => {
  const sorted = [...values].sort((a, b) => a - b);
  const pick = q => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
  return {mean: +(values.reduce((a, b) => a + b, 0) / values.length).toFixed(2), p50: +pick(.5).toFixed(2), p95: +pick(.95).toFixed(2), max: +sorted.at(-1).toFixed(2)};
};

let controls = {};
function Harness({rows: initialRows, columns}) {
  const [rows, setRows] = useState(initialRows);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState([]);
  controls = {setRows, setQuery, setSort, rows};
  return <DataGrid rows={rows} columns={columns} getRowId={getRowId} height={600} ariaLabel="Benchmark grid"
    query={query} onQueryChange={setQuery} sort={sort} onSortChange={setSort}
    onCellEdit={({id, columnId, value}) => setRows(current => current.map(row => row.id === id ? {...row, [columnId]: value} : row))} />;
}

/** Records every frame interval while `work` runs. */
async function sampleFrames(work) {
  const intervals = []; let last = performance.now(), running = true;
  const tick = now => {intervals.push(now - last); last = now; if (running) requestAnimationFrame(tick);};
  requestAnimationFrame(tick);
  await work();
  running = false;
  await frames(1);
  intervals.shift();
  const total = intervals.reduce((a, b) => a + b, 0);
  return {fps: +(1000 * intervals.length / total).toFixed(1), frameMs: summary(intervals), longFrames: intervals.filter(ms => ms > 50).length, frames: intervals.length};
}

async function mount() {
  const rows = makeRows(rowCount, columnCount), columns = makeColumns(columnCount);
  const root = createRoot(document.getElementById('root'));
  const start = performance.now();
  flushSync(() => root.render(<Harness rows={rows} columns={columns} />));
  const commit = performance.now() - start;
  await frames();
  return {mountMs: +(performance.now() - start).toFixed(2), commitMs: +commit.toFixed(2), rows, columns};
}

async function timed(action, until = () => true) {
  const start = performance.now();
  flushSync(action);
  while (!until()) await frames(1);
  await frames();
  return +(performance.now() - start).toFixed(2);
}

const scenarios = {
  async render() {
    const {mountMs, commitMs} = await mount();
    return {ms: mountMs, commitMs, domRows: document.querySelectorAll('.sg-row').length};
  },
  async sort() {
    await mount();
    const asc = await timed(() => controls.setSort([{id: 'value', direction: 'asc'}]));
    const desc = await timed(() => controls.setSort([{id: 'value', direction: 'desc'}]));
    return {ms: +((asc + desc) / 2).toFixed(2), ascMs: asc, descMs: desc};
  },
  async filter() {
    await mount();
    const narrow = await timed(() => controls.setQuery('Row 12345'));
    const clear = await timed(() => controls.setQuery(''));
    const broad = await timed(() => controls.setQuery('G3'));
    return {ms: +((narrow + broad) / 2).toFixed(2), narrowMs: narrow, broadMs: broad, clearMs: clear};
  },
  async scroll() {
    await mount();
    const el = scroller();
    const result = await sampleFrames(async () => {
      for (let i = 0; i < 240; i++) {el.scrollTop += 180; await frames(1);}
      el.scrollTop = el.scrollHeight / 2; await frames(1);
      for (let i = 0; i < 60; i++) {el.scrollTop -= 900; await frames(1);}
    });
    return {ms: result.frameMs.p95, ...result};
  },
  async hscroll() {
    const {mountMs} = await mount();
    const el = scroller();
    const result = await sampleFrames(async () => {
      for (let i = 0; i < 180; i++) {el.scrollLeft += 160; await frames(1);}
    });
    return {ms: mountMs, mountMs, domCells: document.querySelectorAll('.sg-row:first-child .sg-cell').length, ...result};
  },
  async edit() {
    await mount();
    const samples = [];
    for (let i = 0; i < 10; i++) {
      const cell = [...document.querySelectorAll('.sg-row')][i + 1].querySelectorAll('.sg-cell')[1];
      const open = performance.now();
      cell.dispatchEvent(new MouseEvent('dblclick', {bubbles: true}));
      let input; while (!(input = document.querySelector('.pg-editor input'))) await frames(1);
      const opened = performance.now() - open;
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(input, String(i + 1)); input.dispatchEvent(new Event('input', {bubbles: true}));
      const commit = performance.now();
      input.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}));
      while (document.querySelector('.pg-editor input')) await frames(1);
      await frames(1);
      samples.push({opened, committed: performance.now() - commit});
    }
    const open = summary(samples.map(s => s.opened)), commit = summary(samples.map(s => s.committed));
    return {ms: commit.p50, openMs: open, commitMs: commit};
  },
  async live() {
    await mount();
    // `rate` row updates per second, delivered in 10 batches per second for 3 seconds.
    const perBatch = Math.max(1, Math.round(rate / 10)), commits = [];
    let cursor = 0;
    const result = await sampleFrames(async () => {
      for (let batch = 0; batch < 30; batch++) {
        const started = performance.now();
        flushSync(() => controls.setRows(current => {
          const next = current.slice();
          // Update rows near the top so the changes are visible and re-rendered.
          for (let i = 0; i < perBatch; i++) {const index = (cursor++ * 7) % Math.min(next.length, 200); next[index] = {...next[index], value: next[index].value + 1};}
          return next;
        }));
        commits.push(performance.now() - started);
        await new Promise(resolve => setTimeout(resolve, Math.max(0, 100 - (performance.now() - started))));
      }
    });
    return {ms: summary(commits).p95, updatesPerSecond: rate, commitMs: summary(commits), ...result};
  },
  async memory() {
    // The runner reads JS heap size through the DevTools protocol before and after mounting.
    const {mountMs} = await mount();
    return {ms: mountMs};
  },
  async worker() {
    const rows = makeRows(rowCount, 4), columns = makeColumns(4);
    const input = {rows, columns: columns.map(({id}) => ({id})), sort: [{id: 'value', direction: 'asc'}], query: ''};
    // Main thread: the page cannot paint until the sort finishes.
    const main = await sampleFrames(async () => {
      await frames(2);
      const start = performance.now(); buildRowModel(rows, input.columns, {sort: input.sort}); scenarios.mainMs = performance.now() - start;
      await frames(2);
    });
    const worker = createGridWorker({createWorker: () => new Worker('/worker.js', {type: 'module'})});
    await worker.run({...input, rows: rows.slice(0, 10)}); // start the worker outside the measurement
    let workerMs = 0;
    const off = await sampleFrames(async () => {
      await frames(2);
      const start = performance.now(); await worker.run(input); workerMs = performance.now() - start;
      await frames(2);
    });
    worker.dispose();
    return {ms: +workerMs.toFixed(2), mainThreadMs: +scenarios.mainMs.toFixed(2), workerMs: +workerMs.toFixed(2),
      mainThreadLongestFrameMs: main.frameMs.max, workerLongestFrameMs: off.frameMs.max};
  },
};

window.tablioBench = {
  scenario, rowCount, columnCount, rate,
  run: () => scenarios[scenario](),
};
document.title = 'ready';
