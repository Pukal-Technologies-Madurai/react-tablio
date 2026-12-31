import { examples } from './examples/registry';
import { categories } from './navigation';
import { formatDate, releases, findVersion } from './versions';

/** The one address search engines should show. Copies on other hosts, such as Vercel, point here too. */
export const siteUrl = 'https://pukal-technologies-madurai.github.io/react-tablio/';
/** Archived versions are built with a relative base and live in a subfolder, so only they still use hash addresses. */
export const usesHashRoutes = import.meta.env.BASE_URL === './';

export type PageMeta = { title: string; description: string };
const suffix = ' · React Tablio';
const fixed: Record<string, PageMeta> = {
  '/': {
    title: 'React Tablio (@tablio/react) · Free React data grid',
    description: 'React Tablio is a free, MIT-licensed React data grid, published on npm as @tablio/react. Sorting, filtering, grouping, inline editing, Excel export, themes and live examples.',
  },
  '/docs': { title: `Documentation${suffix}`, description: 'Guides, live examples and the API reference of React Tablio, the React data grid published on npm as @tablio/react.' },
  '/showcase': { title: `Themed React tables with source${suffix}`, description: 'Themed React tables built with React Tablio (@tablio/react), each with its source code: scoreboards, price lists, statements, schedules and more.' },
};

/** Removes the trailing slash that static hosts add to folder addresses. */
export const cleanPath = (path: string) => path.replace(/\/+$/, '') || '/';
export const canonicalUrl = (path: string) => siteUrl + (path === '/' ? '' : `${path.slice(1)}/`);

const guides = categories.flatMap(category => category.pages);
export const sitePaths = [...new Set([...Object.keys(fixed), ...guides.map(page => page.to), ...releases.map(release => `/releases/${release.version}`)])];

/** The title and description of a page, or undefined when the page does not exist. */
export function pageMeta(path: string): PageMeta | undefined {
  if (fixed[path]) return fixed[path];
  const release = releases.find(item => path === `/releases/${item.version}`);
  if (release) {
    const published = findVersion(release.version);
    return {
      title: `v${release.version} release notes${suffix}`,
      description: `What changed in @tablio/react ${release.version}${release.title ? `: ${release.title}` : ''}.${published ? ` Published ${formatDate(published.date)}.` : ''} Release notes and examples of the React Tablio data grid.`,
    };
  }
  const page = guides.find(item => item.to === path);
  if (!page) return undefined;
  const example = examples.find(item => path === `/examples/${item.id}`);
  return example
    ? { title: `${example.title}: React data grid example${suffix}`, description: `${example.description} A live React Tablio (@tablio/react) example with source code.` }
    : { title: `${page.title}${suffix}`, description: `${page.text} Part of the documentation of React Tablio (@tablio/react), a free React data grid.` };
}

/** Keeps the document head right while the reader moves between pages without loading them again. */
export function applyMeta(path: string) {
  const meta = pageMeta(path);
  document.title = meta?.title ?? `Page not found${suffix}`;
  if (meta) document.querySelector('meta[name="description"]')?.setAttribute('content', meta.description);
  if (usesHashRoutes) return;
  let link = document.querySelector('link[rel="canonical"]');
  if (!meta) { link?.remove(); return; }
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.append(link);
  }
  link.setAttribute('href', canonicalUrl(path));
}
