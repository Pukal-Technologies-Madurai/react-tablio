// Runs after `vite build`. Search engines saw an empty page before, so this writes real HTML for every page,
// with its own title, description and canonical address, and the sitemap.
import {mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {build} from 'vite';

const docs = fileURLToPath(new URL('../', import.meta.url)), dist = join(docs, 'dist');
const work = join(docs, 'node_modules/.prerender');
const base = process.env.DOCS_BASE ?? '/';
process.env.NODE_ENV = 'production';
await build({root: docs, logLevel: 'warn', publicDir: false, build: {ssr: 'src/entry-server.tsx', outDir: work, emptyOutDir: true}});
const {render, pageMeta, sitePaths, canonicalUrl, siteUrl} = await import(pathToFileURL(join(work, 'entry-server.js')).href);

const template = readFileSync(join(dist, 'index.html'), 'utf8');
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
/** Fails instead of silently writing a page without its content. A function keeps `$` in the content literal. */
const replace = (html, pattern, value) => {
  if (!pattern.test(html)) throw new Error(`Not found in index.html: ${pattern}`);
  return html.replace(pattern, () => value);
};
const known = new Set(sitePaths);
/** Folder addresses end with a slash. Linking to them directly saves search engines a redirect. */
const withSlashes = html => html.replace(/href="([^"#?]+)"/g, (all, href) =>
  href !== base && href.startsWith(base) && known.has(`/${href.slice(base.length)}`) ? `href="${href}/"` : all);
const write = (file, text) => { const path = join(dist, file); mkdirSync(dirname(path), {recursive: true}); writeFileSync(path, text); };
const page = async (path, title, head) =>
  replace(replace(replace(template, /<title>.*?<\/title>/, `<title>${escape(title)}</title>`),
    /<meta name="description"[^>]*>/, head), /<div id="root"><\/div>/, `<div id="root">${withSlashes(await render(path))}</div>`);

for (const path of sitePaths) {
  const {title, description} = pageMeta(path), url = canonicalUrl(path);
  const head = [
    `<meta name="description" content="${escape(description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="React Tablio" />',
    `<meta property="og:title" content="${escape(title)}" />`,
    `<meta property="og:description" content="${escape(description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    '<meta name="twitter:card" content="summary" />',
  ];
  if (path === '/') {
    const {version} = JSON.parse(readFileSync(join(docs, '../package.json'), 'utf8'));
    const repository = 'https://github.com/Pukal-Technologies-Madurai/react-tablio', npm = 'https://www.npmjs.com/package/@tablio/react';
    const data = {'@context': 'https://schema.org', '@graph': [
      {'@type': 'WebSite', name: 'React Tablio', alternateName: ['Tablio', 'react-tablio', '@tablio/react'], url: siteUrl},
      {'@type': 'SoftwareSourceCode', name: 'React Tablio', alternateName: '@tablio/react', description, url: siteUrl, codeRepository: repository,
        programmingLanguage: 'TypeScript', runtimePlatform: 'React', license: 'https://opensource.org/license/mit', version, sameAs: [repository, npm]},
    ]};
    head.push(`<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`);
  }
  write(path === '/' ? 'index.html' : `${path.slice(1)}/index.html`, await page(path, title, head.join('\n    ')));
}
// Static hosts answer unknown addresses with this file and status 404.
write('404.html', await page('/404', 'Page not found · React Tablio', '<meta name="robots" content="noindex" />'));

const {date} = JSON.parse(readFileSync(join(docs, 'versions.json'), 'utf8'))[0];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${
  sitePaths.map(path => `  <url><loc>${canonicalUrl(path)}</loc><lastmod>${date}</lastmod></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}sitemap.xml\n`);
rmSync(work, {recursive: true, force: true});
console.log(`Prerendered ${sitePaths.length} pages`);
// Examples may leave timers or sockets open.
process.exit(0);
