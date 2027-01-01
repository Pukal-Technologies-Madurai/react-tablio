import type { Example } from '../examples/registry';
import { sharedSources } from '../examples/registry';
import { packageName, packageVersion } from '../version';

const colors = ':root{color-scheme:light;--text:#29433a;--muted:#4d655b;--heading:#0c211a;--accent:#087f6b;--accent-dark:#056454;--danger:#b42318;--panel:#fdfffe;--panel-2:#f1f7f3;--mint:#def1e8;--border:#cbdad1;--display:system-ui,sans-serif;color:var(--text);font-family:system-ui,sans-serif}body{padding:20px}';

/** A small Vite project with one example in it. */
export function onlineProject(example: Example, demoStyles: string): Record<string, string> {
  const files = Object.fromEntries([{ name: example.file, code: example.source }, ...sharedSources].map(({ name, code }) => [`src/${name}`, code]));
  const usesDatePicker = example.source.includes("'react-datepicker'");
  const name = example.file.replace('.tsx', '');
  return {
    ...files,
    'src/main.tsx': `import { Suspense } from 'react';\nimport { createRoot } from 'react-dom/client';\nimport ${name} from './${name}';\nimport './demo.css';\n\ncreateRoot(document.getElementById('root')!).render(<Suspense><${name} /></Suspense>);\n`,
    'src/demo.css': `${colors}\n${demoStyles}`,
    'index.html': `<!doctype html>\n<html lang="en">\n  <head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>${example.title.replaceAll('&', '&amp;')}</title></head>\n  <body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body>\n</html>\n`,
    'vite.config.js': "import react from '@vitejs/plugin-react';\n\nexport default { plugins: [react()] };\n",
    'tsconfig.json': JSON.stringify({ compilerOptions: { target: 'ES2022', lib: ['ES2022', 'DOM', 'DOM.Iterable'], module: 'ESNext', moduleResolution: 'Bundler', jsx: 'react-jsx', strict: true, skipLibCheck: true, noEmit: true, types: ['vite/client'] }, include: ['src'] }, null, 2),
    'package.json': JSON.stringify({
      name: `tablio-${example.id}`, private: true, type: 'module', scripts: { dev: 'vite', build: 'vite build' },
      dependencies: { [packageName]: `^${packageVersion}`, react: '^19.0.0', 'react-dom': '^19.0.0', ...usesDatePicker ? { 'react-datepicker': '^8.10.0' } : {} },
      devDependencies: { '@types/react': '^19.0.0', '@types/react-dom': '^19.0.0', '@vitejs/plugin-react': '^5.1.0', typescript: '~5.9.3', vite: '^7.2.2' },
    }, null, 2),
  };
}

/** Started when the pointer reaches the button. Browsers block a new tab that opens long after the click. */
export const loadDemoStyles = async () => (await import('../styles.css?raw')).default;

/** Opens the project in StackBlitz. Its form interface needs no script from them on this site, and nothing is sent before the click. */
export async function openOnline(example: Example) {
  const styles = await loadDemoStyles();
  const form = document.createElement('form');
  form.method = 'POST'; form.action = `https://stackblitz.com/run?file=src/${encodeURIComponent(example.file)}`; form.target = '_blank'; form.rel = 'noopener'; form.hidden = true;
  const add = (name: string, value: string) => { const input = document.createElement('textarea'); input.name = name; input.value = value; form.append(input); };
  add('project[title]', `React Tablio: ${example.title}`); add('project[template]', 'node');
  for (const [path, code] of Object.entries(onlineProject(example, styles))) add(`project[files][${path}]`, code);
  document.body.append(form); form.submit(); form.remove();
}
