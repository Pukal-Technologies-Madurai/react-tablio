// The public API as a list, so that a change to it is always a decision:
//   npm run api:check              fails when the list in api-surface.json does not match the code
//   npm run api:check -- --write   accepts the new API
// From 1.0 on, a name may leave this list only with a major version.
import {readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';

const root = new URL('../', import.meta.url), file = new URL('api-surface.json', root);
const {exports} = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));
const entries = Object.entries(exports).filter(([, target]) => target.types);
const local = target => fileURLToPath(new URL(target, root));
const program = ts.createProgram(entries.map(([, target]) => local(target.types)), {module: ts.ModuleKind.NodeNext, moduleResolution: ts.ModuleResolutionKind.NodeNext, strict: true});
const checker = program.getTypeChecker();
// The members of these types are what people write in their code every day.
const detailed = ['DataGridProps', 'GridColumn', 'GridApi', 'GridState', 'GridPlugin', 'GridColors', 'GridLocaleText'];
const surface = {}, problems = [];
for (const [name, target] of entries) {
  const running = Object.keys(await import(new URL(target.default, root)));
  const symbols = checker.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(local(target.types))));
  const values = [], types = [];
  for (const exported of symbols) {
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    (symbol.flags & ts.SymbolFlags.Value ? values : types).push(exported.name);
    if (name === '.' && detailed.includes(exported.name)) {
      const members = checker.getPropertiesOfType(checker.getDeclaredTypeOfSymbol(symbol));
      (surface.members ??= {})[exported.name] = members.map(member => member.name + (member.flags & ts.SymbolFlags.Optional ? '?' : '')).sort();
    }
  }
  for (const value of running) if (!values.includes(value)) problems.push(`${name}: ${value} has no type`);
  for (const value of values) if (!running.includes(value)) problems.push(`${name}: ${value} is declared but not exported`);
  (surface.entries ??= {})[name] = {values: values.sort(), types: types.sort()};
}
const text = JSON.stringify(surface, null, 1) + '\n';
if (process.argv.includes('--write')) await writeFile(file, text);
else {
  const list = ({entries: modules, members}) => new Set([...Object.entries(modules).flatMap(([name, {values, types}]) => [...values, ...types].map(item => `${name} ${item}`)), ...Object.entries(members).flatMap(([type, names]) => names.map(item => `${type}.${item}`))]);
  const before = list(JSON.parse(await readFile(file, 'utf8'))), now = list(surface);
  for (const item of before) if (!now.has(item)) problems.push(`gone or changed: ${item}`);
  for (const item of now) if (!before.has(item)) problems.push(`new: ${item}`);
}
if (problems.length) {
  console.error(`The public API differs from api-surface.json:\n${problems.map(item => `- ${item}`).join('\n')}\nIf this is intended, run: npm run api:check -- --write`);
  process.exitCode = 1;
} else console.log(`Public API: ${Object.values(surface.entries).reduce((sum, {values, types}) => sum + values.length + types.length, 0)} names in ${entries.length} entry points, unchanged`);
