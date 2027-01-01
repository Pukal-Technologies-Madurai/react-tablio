// Runs the tests and type checks the examples of earlier releases against today's source, to find what an upgrade would break:
//   npm run test:regression
// It needs the git history. A difference that was announced is listed below; any other failure is a regression.
import {execFileSync, spawn} from 'node:child_process';
import {cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const releases = {'0.2.0-beta.2': 'd91913d', '0.4.0': 'ffa248c', '0.5.0': '42d1d7e', '0.5.1': '0691169', '0.6.0': '7d70b31', '0.7.0': '1a5ccb0', '0.8.0': '8eef3ca'};
const announced = {
  'column hide, pin state and keyboard resizing are controlled callbacks': '0.5.1: pinning moved from a select in the toolbar to the header menu and the Columns panel',
  'effective column state includes defaults and pinned columns have contiguous geometry': '0.5.1: columns fill the grid; fillWidth={false} keeps exact widths',
  'the column header is one Tab stop with arrow navigation, sorting and resizing': '0.5.1: columns fill the grid; fillWidth={false} keeps exact widths',
  'cell formats style cells without changing geometry': '0.5.1: columns fill the grid; fillWidth={false} keeps exact widths',
  'pointer dragging reorders headers in both directions without sorting': '0.5.1: the other columns move while a header is dragged',
  'rows move by pointer and by keyboard, and the move is announced': '0.8.0: a drag ends where the pointer is released',
  'react.integration.mjs': '0.5.1: each header has a second button, for its menu',
};
const base = mkdtempSync(join(tmpdir(), 'tablio-regression-'));
const run = (args, cwd) => new Promise(resolve => {
  const child = spawn(process.execPath, args, {cwd});
  let output = '';
  for (const stream of [child.stdout, child.stderr]) stream.on('data', data => { output += data; });
  child.on('close', code => resolve({code, output}));
});
let regressions = 0;
async function check([version, commit]) {
  const cwd = join(base, version);
  mkdirSync(cwd);
  writeFileSync(join(cwd, 'old.tar'), execFileSync('git', ['archive', '--format=tar', commit, 'test', 'examples'], {cwd: root, maxBuffer: 1 << 28}));
  execFileSync('tar', ['-xf', 'old.tar'], {cwd});
  for (const item of ['src', 'package.json']) cpSync(join(root, item), join(cwd, item), {recursive: true});
  symlinkSync(join(root, 'node_modules'), join(cwd, 'node_modules'), 'junction');
  const tests = readdirSync(join(cwd, 'test')).filter(name => name.endsWith('.test.js') || name === 'react.integration.mjs').map(name => `test/${name}`);
  const {output} = await run(['--test', '--test-reporter=tap', ...tests], cwd);
  const count = Number(output.match(/^# tests (\d+)/m)?.[1]), failures = [...new Set([...output.matchAll(/^\s*not ok \d+ - (.+)$/gm)].map(match => match[1].replace(/^.*[\\/]/, '')))].filter(name => !name.endsWith('.test.js'));
  const unknown = failures.filter(name => !announced[name]);
  const types = await run([join(root, 'node_modules/typescript/bin/tsc'), '--noEmit', '--strict', '--module', 'esnext', '--moduleResolution', 'bundler', '--target', 'es2022', '--jsx', 'react-jsx', '--skipLibCheck', ...readdirSync(join(cwd, 'examples')).filter(name => name.endsWith('.tsx')).map(name => `examples/${name}`)], cwd);
  if (!count) unknown.push('the tests did not run');
  if (types.code) unknown.push(`examples do not compile:\n${types.output}`);
  regressions += unknown.length;
  console.log(`${version}: ${count - failures.length}/${count} old tests pass, ${failures.filter(name => announced[name]).length} announced differences, examples ${types.code ? 'FAIL' : 'compile'}${unknown.length ? `\n  REGRESSION: ${unknown.join('\n  REGRESSION: ')}` : ''}`);
}
const jobs = Object.entries(releases);
try { await Promise.all([1, 2, 3].map(async () => { for (let job; job = jobs.shift();) await check(job); })); }
finally { rmSync(base, {recursive: true, force: true, maxRetries: 5, retryDelay: 300}); }
process.exitCode = regressions ? 1 : 0;
