import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import Glass from '../glass/Glass';
import { categories } from '../navigation';
import { packageVersion } from '../version';
import { docsUrl, docsVersions, formatDate, hasPage, releaseLines, type DocsVersion } from '../versions';

function VersionRow({ item, page, from }: { item: DocsVersion; page: string; from: string }) {
  return <li className="version-row">
    <a className="version-open" href={docsUrl(item, page)} aria-current={item.version === from || undefined}>
      <strong>v{item.version}</strong><span>{item.title}</span><ArrowRight size={17} /></a>
    <p><span>{formatDate(item.date)}</span>{item.version === packageVersion && <span className="release-current">Latest</span>}{item.version === from && <span>You came from here</span>}
      {page !== '/docs' && !hasPage(item, page) && <span>Opens its home page</span>}<Link to={`/releases/${item.version}`} aria-label={`What changed in ${item.version}`}>What changed</Link></p>
  </li>;
}

/** Every version in one place. Archived docs link here too, with the version and the page they came from. */
export default function Versions() {
  const [params] = useSearchParams();
  const [query, setQuery] = useState('');
  const requested = params.get('page') ?? '/docs', from = params.get('from') ?? packageVersion;
  const current = categories.flatMap(category => category.pages).find(item => item.to === requested);
  const page = current ? requested : '/docs';
  const words = query.trim().toLowerCase().replace(/^v(?=\d)/, '');
  const lines = releaseLines(docsVersions.filter(item => `${item.version} ${item.title}`.toLowerCase().includes(words)));
  return <article className="versions">
    <header className="page-heading"><h1>Choose a version</h1>
      <p>{current ? <>You will open <strong>{current.title}</strong> in the version you choose.</> : 'Every published version keeps its own documentation, with the examples running that version.'}</p>
      <label className="drawer-search"><Search size={18} /><span className="visually-hidden">Find a version</span><input type="search" placeholder="Find a version or feature" value={query} onChange={event => setQuery(event.target.value)} /></label></header>
    {lines.map(([line, [newest, ...patches]]) => <Glass as="section" className="version-line" key={line} aria-label={`Version ${line}`}>
      <h2>{line}</h2>
      <div><ul><VersionRow item={newest} page={page} from={from} /></ul>
        {patches.length > 0 && <details open={Boolean(words) || patches.some(item => item.version === from)}><summary>{patches.length === 1 ? '1 earlier release' : `${patches.length} earlier releases`} in {line}</summary>
          <ul>{patches.map(item => <VersionRow key={item.version} item={item} page={page} from={from} />)}</ul></details>}</div>
    </Glass>)}
    {!lines.length && <p role="status">No version matches “{query}”.</p>}
  </article>;
}
