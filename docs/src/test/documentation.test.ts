import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { examples, javascriptName, loadJavaScript, sharedSources } from '../examples/registry';
import { guidance } from '../examples/guidance';
import { onlineProject } from '../components/onlineEditor';
import { sitePaths } from '../seo';

describe('example pages are complete', () => {
  it('has mistakes and working related links for every example', () => {
    expect(Object.keys(guidance).sort()).toEqual(examples.map(example => example.id).sort());
    for (const example of examples) {
      const { mistakes, related } = guidance[example.id];
      expect(mistakes.length, example.id).toBeGreaterThan(0);
      expect(related.length, example.id).toBeGreaterThan(1);
      expect(related, example.id).not.toContain(`/examples/${example.id}`);
      for (const path of related) expect(sitePaths, example.id).toContain(path);
    }
  });

  it('offers every source file as plain JavaScript', async () => {
    for (const name of [...examples.map(example => example.file), ...sharedSources.map(file => file.name)]) {
      const code = await loadJavaScript(name), file = ts.createSourceFile(`x/${javascriptName(name)}`, code, ts.ScriptTarget.ESNext, true);
      // The compiler reports type syntax in a JavaScript file as an error.
      const host = { ...ts.createCompilerHost({}), getSourceFile: (asked: string) => asked === file.fileName ? file : undefined };
      const errors = ts.createProgram([file.fileName], { allowJs: true, noResolve: true, noLib: true, jsx: ts.JsxEmit.Preserve }, host).getSyntacticDiagnostics(file);
      expect(errors.map(error => ts.flattenDiagnosticMessageText(error.messageText, ' ')), name).toEqual([]);
      expect(code, name).toContain('export ');
    }
  }, 30_000);

  it('makes an online project that contains or installs everything an example imports', () => {
    for (const example of examples) {
      const files = onlineProject(example, ''), { dependencies } = JSON.parse(files['package.json']);
      expect(files['src/main.tsx']).toContain(`./${example.file.replace('.tsx', '')}'`);
      for (const [path, code] of Object.entries(files)) if (path.startsWith('src/')) for (const [, from] of code.matchAll(/from '([^']+)'|^import '([^']+)'/gm)) {
        if (!from) continue;
        if (from.startsWith('.')) expect(Object.keys(files).some(name => name.startsWith(`src/${from.slice(2)}.`)), `${example.id}: ${from}`).toBe(true);
        else expect(Object.keys(dependencies), `${example.id}: ${from}`).toContain(from.split('/').slice(0, from.startsWith('@') ? 2 : 1).join('/'));
      }
    }
  });
});
