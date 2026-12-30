import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { categories } from '../navigation';
import { examples } from '../examples/registry';
import { categories as tableCategories, loadSource, themedTables } from '../showcase/tables';

describe('site structure', () => {
  it('puts every example in exactly one category', () => {
    const paths = categories.flatMap(category => category.pages.map(page => page.to));
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths.filter(path => path.startsWith('/examples/')).sort()).toEqual(examples.map(example => `/examples/${example.id}`).sort());
  });

  it('lists every themed table, and each file can be copied on its own', async () => {
    expect(themedTables.map(table => `${table.id}.tsx`).sort()).toEqual(readdirSync('src/showcase').filter(file => file.endsWith('.tsx')).sort());
    for (const table of themedTables) {
      expect(tableCategories).toContain(table.category);
      const source = await loadSource(table.id);
      for (const [, from] of source.matchAll(/from '([^']+)'/g)) expect(from).toMatch(/^(react|@tablio\/react(\/\w+)?)$/);
    }
  });

  it('ships the welcome command', () => expect(existsSync('../bin/welcome.js')).toBe(true));
});
