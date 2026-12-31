import { StrictMode } from 'react';
import { prerenderToNodeStream } from 'react-dom/static';
import { StaticRouter } from 'react-router-dom';
import App from './App';

export { canonicalUrl, pageMeta, sitePaths, siteUrl } from './seo';

/** The HTML of one page, including examples that load on demand. Used by scripts/prerender.mjs. */
export async function render(path: string) {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const { prelude } = await prerenderToNodeStream(
    <StrictMode><StaticRouter basename={base} location={base + path}><App /></StaticRouter></StrictMode>,
    { onError(error) { throw error; } },
  );
  let html = '';
  for await (const chunk of prelude) html += chunk;
  return html;
}
