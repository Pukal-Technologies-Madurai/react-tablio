// Measures what each entry point adds to an application bundle: minified and gzip sizes,
// with react and react-dom external, as an app bundler would treat them.
//   npm run size            print the table and check budgets
//   npm run size -- --json  machine-readable output (used by CI)
import {build} from 'esbuild';
import {gzipSync, brotliCompressSync} from 'node:zlib';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const root = new URL('../', import.meta.url);
const pkg = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));
const budgets = JSON.parse(await readFile(new URL('scripts/bundle-budgets.json', root), 'utf8'));
const entries = Object.entries(pkg.exports).filter(([, target]) => typeof target === 'object');

const results = [];
for (const [subpath, target] of entries) {
  const name = subpath === '.' ? pkg.name : `${pkg.name}${subpath.slice(1)}`;
  const output = await build({
    stdin: {contents: `export * from ${JSON.stringify(fileURLToPath(new URL(target.default, root)))};`, resolveDir: fileURLToPath(root), loader: 'js'},
    bundle: true, minify: true, format: 'esm', platform: 'browser', write: false, treeShaking: true,
    external: ['react', 'react-dom', 'react/jsx-runtime'], define: {'process.env.NODE_ENV': '"production"'}, logLevel: 'error',
  });
  const code = output.outputFiles[0].contents;
  results.push({entry: name, minified: code.length, gzip: gzipSync(code, {level: 9}).length, brotli: brotliCompressSync(code).length});
}
const css = await readFile(new URL('src/style.css', root));
const cssMin = (await build({stdin: {contents: css.toString(), loader: 'css'}, minify: true, write: false, logLevel: 'error'})).outputFiles[0].contents;
results.push({entry: `${pkg.name}/style.css`, minified: cssMin.length, gzip: gzipSync(cssMin, {level: 9}).length, brotli: brotliCompressSync(cssMin).length});

const kb = bytes => `${(bytes / 1024).toFixed(1)} KB`;
const failures = [];
for (const result of results) {
  const limit = budgets[result.entry];
  result.budgetGzip = limit;
  if (limit != null && result.gzip > limit) failures.push(`${result.entry}: ${kb(result.gzip)} gzip > budget ${kb(limit)}`);
}
const report = {package: `${pkg.name}@${pkg.version}`, measuredAt: new Date().toISOString(), results};
await mkdir(new URL('benchmarks/results/', root), {recursive: true});
await writeFile(new URL('benchmarks/results/bundle-size.json', root), JSON.stringify(report, null, 2) + '\n');
if (process.argv.includes('--json')) console.log(JSON.stringify(report));
else {
  console.log('| Entry point | Minified | Gzip | Brotli | Gzip budget |\n|---|---|---|---|---|');
  for (const r of results) console.log(`| \`${r.entry}\` | ${kb(r.minified)} | ${kb(r.gzip)} | ${kb(r.brotli)} | ${r.budgetGzip ? kb(r.budgetGzip) : '-'} |`);
}
if (failures.length) {console.error('Bundle budget exceeded:\n' + failures.map(f => `- ${f}`).join('\n')); process.exitCode = 1;}
