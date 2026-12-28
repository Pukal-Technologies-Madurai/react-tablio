import { existsSync } from 'node:fs';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import App from '../App';
import { examples } from '../examples/registry';
import { packageVersion } from '../version';
import { docsUrl, docsVersions, findVersion, parseChangelog, releases } from '../versions';

const open = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
HTMLDialogElement.prototype.close ??= () => {};
window.scrollTo = () => {};

describe('versions and release notes', () => {
  it('has notes, real examples and archived docs for every published version', () => {
    expect(docsVersions[0].version).toBe(packageVersion);
    for (const item of docsVersions) {
      expect(releases.map(release => release.version)).toContain(item.version);
      for (const id of item.examples) expect(examples.map(example => example.id)).toContain(id);
      if (item.version !== packageVersion) expect(existsSync(`public/v/${item.version}/index.html`)).toBe(true);
    }
  });

  it('reads headings, paragraphs and lists from the changelog', () => {
    expect(parseChangelog('# Changelog\r\n\r\n## 1.2.0: Title\r\n\r\nFirst\r\nline.\r\n\r\n- a\r\n- b\r\n\r\n## 1.1.0-beta.1\r\n\r\n- c\r\n')).toEqual([
      { version: '1.2.0', title: 'Title', blocks: [{ type: 'text', text: 'First line.' }, { type: 'list', items: ['a', 'b'] }] },
      { version: '1.1.0-beta.1', title: undefined, blocks: [{ type: 'list', items: ['c'] }] },
    ]);
  });

  it('keeps the page when the other version has it, and falls back to its home page', () => {
    const old = findVersion('0.2.0-beta.1')!;
    expect(docsUrl(old, '/examples/columns')).toBe('/v/0.2.0-beta.1/index.html#/examples/columns');
    expect(docsUrl(old, '/examples/excel-print')).toBe('/v/0.2.0-beta.1/index.html#/');
  });

  it('switches version from the menu and closes with Escape', async () => {
    const user = userEvent.setup(); open('/examples/columns');
    const button = screen.getByRole('button', { name: /Choose another version/ });
    await user.click(button);
    expect(screen.getByRole('link', { name: /v0\.5\.0/ })).toHaveAttribute('href', '/v/0.5.0/index.html#/examples/columns');
    await user.keyboard('{Escape}');
    expect(button).toHaveAttribute('aria-expanded', 'false'); expect(button).toHaveFocus();
  });

  it('shows the notes with a live example for the current version', async () => {
    open(`/releases/${packageVersion}`);
    const main = within(screen.getByRole('main'));
    expect(main.getByText('What changed')).toBeInTheDocument();
    expect(await main.findAllByRole('grid')).not.toHaveLength(0);
    expect(main.getByLabelText(/source code/)).toHaveTextContent(`npm install @tablio/react@${packageVersion}`);
  });
});
