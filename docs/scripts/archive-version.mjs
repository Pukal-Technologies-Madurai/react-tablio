// Freezes the documentation of a released version, so readers can still open it after newer releases.
//   npm run docs:archive -- 0.5.0 <git tag or commit of that release>
// It takes the docs as they were at that commit, installs that version of the package from npm, builds,
// and copies the result to docs/public/v/<version>/,
// and lists their pages in docs/versions.json for the version page.
import {execFileSync, spawnSync} from 'node:child_process';
import {cpSync, existsSync, lstatSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const [version, ref] = process.argv.slice(2);
if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(version ?? '') || !ref) throw new Error('Usage: npm run docs:archive -- <version> <git ref>');
const root = fileURLToPath(new URL('../../', import.meta.url));
const git = (...args) => execFileSync('git', args, {cwd: root, maxBuffer: 1 << 28});
const show = path => git('show', `${ref}:${path}`).toString();
const packaged = JSON.parse(show('package.json')).version;
if (packaged !== version) throw new Error(`${ref} contains version ${packaged}, not ${version}`);

const versionsPath = join(root, 'docs/versions.json');
const versions = JSON.parse(readFileSync(versionsPath, 'utf8'));
const entry = versions.find(item => item.version === version);
if (!entry) throw new Error(`Add ${version} to docs/versions.json first`);

// The real path matters on Windows, where the temporary folder may have a short 8.3 name.
const work = realpathSync.native(mkdtempSync(join(tmpdir(), 'tablio-docs-')));
const run = (command, cwd) => {
  const result = spawnSync(command, {cwd, shell: true, stdio: 'inherit'});
  if (result.status) throw new Error(`Failed: ${command}`);
};
try {
  writeFileSync(join(work, 'source.tar'), git('archive', '--format=tar', ref));
  run('tar -xf source.tar', work);
  const docs = join(work, 'docs');
  run('npm ci --no-audit --no-fund', docs);
  // The docs link the library source during development. The archive must run what users install.
  run(`npm install --no-save --no-audit --no-fund @tablio/react@${version}`, docs);
  const installed = join(docs, 'node_modules/@tablio/react');
  if (lstatSync(installed).isSymbolicLink() || JSON.parse(readFileSync(join(installed, 'package.json'), 'utf8')).version !== version) throw new Error('The npm package was not installed');
  run('npx vite build --base ./', docs);
  // Search engines should show the current docs, so archives ask not to be listed.
  // An archive never contains the older archives.
  rmSync(join(docs, 'dist/v'), {recursive: true, force: true});
  const page = join(docs, 'dist/index.html'), html = readFileSync(page, 'utf8');
  writeFileSync(page, html.replace('</head>', '  <meta name="robots" content="noindex" />\n  </head>').replace('</body>', `  <script src="../archive.js" data-version="${version}"></script>\n  </body>`));
  const target = join(root, 'docs/public/v', version);
  if (existsSync(target)) rmSync(target, {recursive: true});
  cpSync(join(docs, 'dist'), target, {recursive: true});
} finally {rmSync(work, {recursive: true, force: true, maxRetries: 5, retryDelay: 200});}

const examples = [...show('docs/src/examples/registry.ts').matchAll(/^\s+id: '([\w-]+)', title:/gm)].map(match => `/examples/${match[1]}`);
// The page list moved out of App.tsx after 0.6.0.
let pageSource;
try { pageSource = show('docs/src/navigation.ts'); } catch { pageSource = show('docs/src/App.tsx'); }
const pages = [...pageSource.matchAll(/\{ to: '(\/[\w-]*)'/g)].map(match => match[1]);
entry.pages = [...new Set([...pages, ...examples])];
writeFileSync(versionsPath, JSON.stringify(versions, null, 2) + '\n');
console.log(`Archived ${version}: ${entry.pages.length} pages`);
