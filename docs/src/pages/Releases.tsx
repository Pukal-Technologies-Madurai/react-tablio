import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import CodeBlock from '../components/CodeBlock';
import ExamplePreview from '../components/ExamplePreview';
import NotFound from './NotFound';
import { examples } from '../examples/registry';
import { packageName, packageVersion } from '../version';
import { docsUrl, findVersion, releases, type Release } from '../versions';

const source = 'https://github.com/Pukal-Technologies-Madurai/react-tablio/blob/main/';
const formatDate = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' });

/** `code`, **bold** and [links](url) inside one changelog line. */
function Inline({ text }: { text: string }) {
  return <>{text.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/).map((part, index) => {
    if (part.startsWith('`')) return <code key={index}>{part.slice(1, -1)}</code>;
    if (part.startsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>;
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    return link ? <a key={index} href={/^https?:/.test(link[2]) ? link[2] : source + link[2]} target="_blank" rel="noreferrer">{link[1]}</a> : part;
  })}</>;
}

function Notes({ release }: { release: Release }) {
  return <div className="release-notes">{release.blocks.map((block, index) => block.type === 'text'
    ? <p key={index}><Inline text={block.text} /></p>
    : <ul className="prose-list" key={index}>{block.items.map(item => <li key={item}><Inline text={item} /></li>)}</ul>)}</div>;
}

function ReleaseMeta({ version }: { version: string }) {
  const published = findVersion(version);
  if (!published) return <p className="release-meta"><span>Not published to npm</span></p>;
  return <p className="release-meta">{version === packageVersion && <span className="release-current">Latest</span>}<span>{formatDate(published.date)}</span>
    {version !== packageVersion && <a href={docsUrl(published)}>Documentation for v{version}</a>}</p>;
}

/** Examples open in the documentation of the release itself, so they match its code. */
function ReleaseExamples({ version }: { version: string }) {
  const published = findVersion(version);
  if (!published?.examples.length) return null;
  return <p className="release-examples"><strong>Examples:</strong> {published.examples.map(id => <a key={id} href={docsUrl(published, `/examples/${id}`)}>{examples.find(item => item.id === id)?.shortTitle ?? id}</a>)}</p>;
}

export function ReleasePage() {
  const { version } = useParams();
  const release = releases.find(item => item.version === version), published = findVersion(version ?? '');
  useEffect(() => { if (release) document.title = `v${release.version} release notes · React Tablio`; }, [release]);
  if (!release) return <NotFound />;
  const live = release.version === packageVersion ? examples.filter(item => published?.examples.includes(item.id)) : [];
  return <article>
    <div className="breadcrumb"><Link to="/">Documentation</Link><span>/</span><Link to="/releases">Release notes</Link><span>/</span><strong>v{release.version}</strong></div>
    <header className="page-heading"><div className="eyebrow">v{release.version}</div><h1>{release.title ?? `Version ${release.version}`}</h1><ReleaseMeta version={release.version} /></header>
    <section className="doc-section"><h2>What changed</h2><Notes release={release} /></section>
    {live.length > 0 && <section className="doc-section" id="try-it"><h2>Try it</h2>
      {live.map(example => <div className="release-example" key={example.id}><h3><Link to={`/examples/${example.id}`}>{example.title}</Link></h3><p>{example.instructions[0]}</p><ExamplePreview example={example} /></div>)}</section>}
    {!live.length && <ReleaseExamples version={release.version} />}
    {published && <section className="doc-section"><h2>Install this version</h2><CodeBlock compact language="bash" title="npm" code={`npm install ${packageName}@${release.version}`} /></section>}
  </article>;
}

export default function Releases() {
  return <article>
    <div className="breadcrumb"><Link to="/">Documentation</Link><span>/</span><strong>Release notes</strong></div>
    <header className="page-heading"><div className="eyebrow">Versions</div><h1>Release notes</h1>
      <p>What changed in each version, with examples. Every version published to npm keeps its own documentation; switch with the version menu at the top of the page.</p></header>
    {releases.map(release => <section className="doc-section release-entry" key={release.version} id={`v${release.version}`}>
      <h2><Link to={`/releases/${release.version}`}>v{release.version}</Link>{release.title && <span>{release.title}</span>}</h2>
      <ReleaseMeta version={release.version} /><Notes release={release} /><ReleaseExamples version={release.version} />
    </section>)}
  </article>;
}
