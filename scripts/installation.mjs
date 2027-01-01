// Installs the packed package the way applications do, in projects outside this repository, and uses it there:
//   npm run test:install            all projects
//   npm run test:install -- vite    only those whose name contains "vite"
// Each project type checks, builds for production, and is opened in a browser where it has pages. scripts/compatibility.mjs
// runs the whole test suite against the package; this script is about bundlers, package managers and module settings.
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {cp, mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';

const root = fileURLToPath(new URL('..', import.meta.url)), only = process.argv[2] ?? '';
// Outside the repository, so nothing can be found in its node_modules by accident.
const base = await mkdtemp(path.join(tmpdir(), 'tablio-install-'));
function run(command, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, {cwd, shell: true, env: {...process.env, CI: '1', NEXT_TELEMETRY_DISABLED: '1'}});
    let output = '';
    for (const stream of [child.stdout, child.stderr]) stream.on('data', data => { output += data; });
    child.on('close', code => code ? reject(new Error(`${command}\n${output.slice(-3000)}`)) : resolve(output));
  });
}
const packed = JSON.parse(await run(`npm pack --json --ignore-scripts --pack-destination "${base}"`, root))[0];
const tablio = `file:${path.join(base, packed.filename).replaceAll('\\', '/')}`;

// One small application that uses several entry points, so a bundler has to resolve them all.
const app = `import {useState} from 'react';
import {DataGrid, columnHelper, type CellEdit} from '@tablio/react';
import {Sparkline} from '@tablio/react/charts';
import {toXlsx} from '@tablio/react/excel';
import {de} from '@tablio/react/locales';
import {createGridWorker} from '@tablio/react/worker';
import '@tablio/react/style.css';

type Person = {id: number; name: string; salary: number};
const column = columnHelper<Person>();
const columns = [
  column.field('name', {header: 'Name', editable: true}),
  column.field('salary', {header: 'Salary', format: value => value.toFixed(0)}),
  column.computed('trend', row => row.id, {render: ({value}) => <Sparkline values={[1, value, 3]} label="Trend" />}),
];
const getRowId = (row: Person) => row.id;
export default function App() {
  const [rows, setRows] = useState<Person[]>(() => Array.from({length: 1000}, (_, id) => ({id, name: 'Person ' + id, salary: id * 10})));
  const [note, setNote] = useState('');
  async function check() {
    const file = await toXlsx(rows, columns), processor = createGridWorker();
    const sorted = await processor.run({rows, columns: [{id: 'salary'}], sort: [{id: 'salary', direction: 'desc'}]}, {timeoutMs: 15000});
    processor.dispose();
    setNote(\`file \${file instanceof Blob ? file.size : file.byteLength} worker \${sorted[0].id}\`);
  }
  return <><button onClick={check}>Check</button><output>{note}</output>
    <DataGrid rows={rows} columns={columns} getRowId={getRowId} height={400} showToolbar locale={de}
      onCellEdit={({id, columnId, value}: CellEdit<Person>) => setRows(all => all.map(row => row.id === id ? {...row, [columnId]: value} : row))} /></>;
}
`;
const entry = `import {createRoot} from 'react-dom/client';\nimport App from './App';\ncreateRoot(document.getElementById('root')!).render(<App />);\n`;
const html = '<!doctype html><html lang="en"><head><title>Install test</title></head><body><div id="root"></div>SCRIPT</body></html>';
const tsconfig = (module, moduleResolution) => JSON.stringify({compilerOptions: {module, moduleResolution, target: 'es2022', lib: ['es2022', 'dom'], jsx: 'react-jsx', strict: true, noEmit: true, types: []}, include: ['src']});
const types = {typescript: '^5.9.0', '@types/react': '^19.0.0', '@types/react-dom': '^19.0.0'};
const vite = react => ({
  dependencies: {react, 'react-dom': react}, devDependencies: {...types, vite: '^7.0.0', '@vitejs/plugin-react': '^5.0.0'},
  files: {'src/App.tsx': app, 'src/main.tsx': entry, 'src/css.d.ts': "declare module '*.css';", 'tsconfig.json': tsconfig('esnext', 'bundler'),
    'index.html': html.replace('SCRIPT', '<script type="module" src="/src/main.tsx"></script>'), 'vite.config.js': "import react from '@vitejs/plugin-react';\nexport default {plugins: [react()], base: './'};\n"},
  commands: ['npx tsc', 'npx vite build'], open: 'dist',
});
const projects = {
  'vite, react 19, npm': vite('^19.0.0'),
  'vite, react 18, npm': {...vite('^18.3.1'), devDependencies: {...vite('').devDependencies, '@types/react': '^18.3.0', '@types/react-dom': '^18.3.0'}},
  // pnpm hides packages that were not declared, so a forgotten dependency would show here.
  'vite, react 19, pnpm': {...vite('^19.0.0'), install: 'npx --yes pnpm@9 install --ignore-scripts=false', commands: ['npx --yes pnpm@9 exec tsc', 'npx --yes pnpm@9 exec vite build']},
  'webpack, react 19': {
    dependencies: {react: '^19.0.0', 'react-dom': '^19.0.0'}, devDependencies: {...types, webpack: '^5.0.0', 'webpack-cli': '^6.0.0', 'ts-loader': '^9.0.0', 'css-loader': '^7.0.0', 'style-loader': '^4.0.0'},
    files: {'src/App.tsx': app, 'src/main.tsx': entry, 'src/css.d.ts': "declare module '*.css';", 'tsconfig.json': tsconfig('esnext', 'bundler').replace('"noEmit":true', '"noEmit":false'), 'dist/index.html': html.replace('SCRIPT', '<script src="main.js"></script>'),
      'webpack.config.cjs': "module.exports = {mode: 'production', entry: './src/main.tsx', resolve: {extensions: ['.tsx', '.ts', '.js']}, performance: {hints: false}, module: {rules: [{test: /\\.tsx?$/, use: 'ts-loader'}, {test: /\\.css$/, use: ['style-loader', 'css-loader']}]}};"},
    commands: ['npx webpack'], open: 'dist',
  },
  'node, nodenext types and require': {
    dependencies: {react: '^19.0.0', 'react-dom': '^19.0.0'}, devDependencies: types, packageType: 'commonjs',
    files: {'src/check.mts': "import {toCsv} from '@tablio/react/core';\nimport {groupRows} from '@tablio/react/models';\nimport type {GridColumn} from '@tablio/react';\nconst columns: GridColumn<{id: number}>[] = [{id: 'id'}];\nconst text: string = toCsv([{id: 1}], columns);\nexport {text, groupRows};\n", 'tsconfig.json': tsconfig('nodenext', 'nodenext'),
      // Node.js 20.19 and 22.12 can load ES modules with require.
      'check.cjs': "const {toCsv} = require('@tablio/react/core');\nconst {renderToString} = require('react-dom/server');\nconst {createElement} = require('react');\nconst {DataGrid} = require('@tablio/react');\nif (!toCsv([{id: 1}], [{id: 'id'}]).includes('1')) throw new Error('csv');\nif (!renderToString(createElement(DataGrid, {rows: [{id: 7}], columns: [{id: 'id'}], getRowId: row => row.id})).includes('>7<')) throw new Error('grid');\n"},
    commands: ['npx tsc', 'node check.cjs'],
  },
  'next.js, tailwind, shadcn/ui': {copy: 'examples/nextjs', commands: ['npx next build'], start: true},
};

const pages = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css'};
function serve(directory) {
  const server = createServer(async (request, response) => {
    const file = path.join(directory, request.url === '/' ? 'index.html' : path.normalize(decodeURIComponent(request.url.split('?')[0])));
    const body = await readFile(file).catch(() => null);
    response.writeHead(body ? 200 : 404, {'Content-Type': pages[path.extname(file)] ?? 'application/octet-stream'}).end(body);
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}
const browser = await chromium.launch({channel: process.env.PLAYWRIGHT_BROWSER === 'chromium' ? undefined : 'msedge'});
async function open(url, full) {
  const page = await browser.newPage(), problems = [];
  page.on('pageerror', error => problems.push(error.message));
  await page.goto(url);
  await page.getByRole('gridcell').first().waitFor();
  const styled = await page.locator('.sg-grid').first().evaluate(element => getComputedStyle(element).getPropertyValue('--pg-border') !== '');
  if (!styled) problems.push('The style sheet is missing');
  if (full) {
    await page.getByRole('button', {name: 'Check'}).click();
    await page.getByText(/file \d+ worker 999/).waitFor({timeout: 20000});
  }
  await page.close();
  if (problems.length) throw new Error(problems.join('\n'));
}

let port = 4610;
async function check(name, project) {
  const cwd = path.join(base, name.replace(/\W+/g, '-'));
  await mkdir(path.join(cwd, 'src'), {recursive: true});
  if (project.copy) {
    await cp(path.join(root, project.copy), cwd, {recursive: true, filter: file => !/node_modules|[\\/]\.next/.test(file)});
    const manifest = JSON.parse(await readFile(path.join(cwd, 'package.json'), 'utf8'));
    manifest.dependencies['@tablio/react'] = tablio;
    await writeFile(path.join(cwd, 'package.json'), JSON.stringify(manifest, null, 2));
    await rm(path.join(cwd, 'package-lock.json'), {force: true});
  } else {
    await writeFile(path.join(cwd, 'package.json'), JSON.stringify({name: 'tablio-install-test', private: true, type: project.packageType ?? 'module', dependencies: {...project.dependencies, '@tablio/react': tablio}, devDependencies: project.devDependencies}, null, 2));
    for (const [file, text] of Object.entries(project.files)) { await mkdir(path.dirname(path.join(cwd, file)), {recursive: true}); await writeFile(path.join(cwd, file), text); }
  }
  await run(project.install ?? 'npm install --no-audit --no-fund', cwd);
  for (const command of project.commands) await run(command, cwd);
  if (project.open) { const server = await serve(path.join(cwd, project.open)); try { await open(`http://127.0.0.1:${server.address().port}/`, true); } finally { server.close(); } }
  if (project.start) {
    const at = port++, child = spawn(process.execPath, [path.join(cwd, 'node_modules/next/dist/bin/next'), 'start', '-p', String(at)], {cwd, stdio: 'ignore'});
    try {
      for (let tries = 0; ; tries++) { try { await fetch(`http://127.0.0.1:${at}/`); break; } catch (error) { if (tries > 60) throw error; await new Promise(resolve => setTimeout(resolve, 500)); } }
      await open(`http://127.0.0.1:${at}/`);
    } finally { child.kill(); }
  }
}

const jobs = Object.entries(projects).filter(([name]) => name.includes(only)), failed = [];
await Promise.all([1, 2, 3].map(async () => {
  for (let job; job = jobs.shift();) {
    const started = Date.now();
    try { await check(...job); console.log(`passed  ${job[0]} (${Math.round((Date.now() - started) / 1000)} s)`); }
    catch (error) { failed.push(job[0]); console.error(`FAILED  ${job[0]}\n${error.message}`); }
  }
}));
await browser.close();
if (failed.length) { console.error(`The projects are in ${base}`); process.exitCode = 1; }
else await rm(base, {recursive: true, force: true, maxRetries: 5, retryDelay: 300}).catch(() => {});
