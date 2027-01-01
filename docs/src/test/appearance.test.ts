import { beforeEach, expect, test, vi } from 'vitest';

const root = document.documentElement;
const load = async () => { vi.resetModules(); return import('../appearance'); };
beforeEach(() => { localStorage.clear(); delete root.dataset.look; });

test('the page starts in the classic look with ledger folds chosen', async () => {
  const { chosenBackground, glassStrength } = await load();
  expect(glassStrength()).toBe(0);
  expect(chosenBackground()).toBe('ledger-folds');
  expect(root.dataset.look).toBeUndefined();
});

test('strength and background are remembered, and 1 turns the glass off', async () => {
  const first = await load();
  first.setGlass(100); first.setBackground('green-hills');
  expect(first.glassStrength()).toBe(1);
  expect(root.dataset.look).toBe('glass');
  const second = await load();
  expect(second.glassStrength()).toBe(1);
  expect(second.chosenBackground()).toBe('green-hills');
  second.setGlass(1);
  expect(root.dataset.look).toBeUndefined();
});

test('stored values that make no sense are ignored', async () => {
  localStorage.setItem('tablio-glass', 'loud'); localStorage.setItem('tablio-background', 'constructor');
  const broken = await load();
  expect(broken.glassStrength()).toBe(0);
  expect(broken.chosenBackground()).toBe('ledger-folds');
  broken.setGlass(900);
  expect(broken.glassStrength()).toBe(1);
});
