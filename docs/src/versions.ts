import versions from '../versions.json';
import changelog from '../../CHANGELOG.md?raw';
import { packageVersion } from './version';

export type DocsVersion = { version: string; date: string; title: string; examples: string[]; pages?: string[] };
/** Every version published to npm, newest first. Older ones keep a frozen copy of their docs in public/v. */
export const docsVersions: DocsVersion[] = versions;
export const findVersion = (version: string) => docsVersions.find(item => item.version === version);

export const hasPage = (target: DocsVersion, path: string) => target.version === packageVersion || Boolean(target.pages?.includes(path));
/** Opens the same page in another version, or that version's home page when it did not exist yet. */
export function docsUrl(target: DocsVersion, path = '/docs') {
  // Archived docs have a relative base and hash addresses.
  const base = import.meta.env.BASE_URL;
  if (target.version === packageVersion) return base === './' ? `#${path}` : `${base}${path.slice(1)}`;
  // Until 0.6 the documentation started at the root address.
  return `${base}v/${target.version}/index.html#${[path, '/docs'].find(page => hasPage(target, page)) ?? '/'}`;
}
export const formatDate = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' });
/** Groups versions by minor release, such as 0.5, keeping their order. */
export function releaseLines(items: DocsVersion[]): [string, DocsVersion[]][] {
  const lines = new Map<string, DocsVersion[]>();
  for (const item of items) {
    const line = item.version.split('.').slice(0, 2).join('.');
    lines.set(line, [...lines.get(line) ?? [], item]);
  }
  return [...lines];
}

/** The newest release that added or changed an example. */
export const exampleRelease = (id: string) => docsVersions.find(item => item.examples.includes(id));

export type NoteBlock = { type: 'text'; text: string } | { type: 'list'; items: string[] };
export type Release = { version: string; title?: string; blocks: NoteBlock[] };

/** Reads the small part of Markdown that CHANGELOG.md uses: version headings, paragraphs and flat lists. */
export function parseChangelog(text: string): Release[] {
  return text.replaceAll('\r\n', '\n').split(/^## /m).slice(1).map(section => {
    const [heading, ...lines] = section.split('\n');
    const [, version, title] = /^(\S+?)(?::\s*(.+))?$/.exec(heading.trim()) ?? [];
    if (!version) throw new Error(`Unreadable changelog heading: ${heading}`);
    const blocks: NoteBlock[] = [];
    let open = false;
    for (const line of lines) {
      const last = blocks.at(-1);
      if (!line.trim()) { open = false; continue; }
      if (line.startsWith('- ')) {
        if (last?.type === 'list') last.items.push(line.slice(2)); else blocks.push({ type: 'list', items: [line.slice(2)] });
      } else if (open && last?.type === 'text') last.text += ` ${line.trim()}`;
      else if (open && last?.type === 'list') last.items[last.items.length - 1] += ` ${line.trim()}`;
      else blocks.push({ type: 'text', text: line.trim() });
      open = true;
    }
    return { version, title, blocks };
  });
}
export const releases = parseChangelog(changelog);
