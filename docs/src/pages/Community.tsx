import { Link } from 'react-router-dom';
import { repo } from '../components/SiteHeader';

const file = (path: string) => `${repo}/blob/main/.github/${path}`;
export default function Community() {
  return <article>
    <div className="breadcrumb"><Link to="/docs">Documentation</Link><span>/</span><strong>Community</strong></div>
    <header className="page-heading"><h1>Community</h1><p>Tablio is free and made in the open. You can help without writing code.</p></header>
    <section className="doc-section"><h2>Get help</h2><ul className="prose-list">
      <li><strong>A question or a bug:</strong> <a href={`${repo}/issues/new/choose`} target="_blank" rel="noreferrer">open an issue</a>. A small example that shows the problem gets an answer soonest; use <em>Edit online</em> on any example to make one.</li>
      <li><strong>A security problem:</strong> do not post it. Follow the <a href={file('SECURITY.md')} target="_blank" rel="noreferrer">security policy</a>.</li></ul>
      <p>Volunteers answer, so we cannot promise a time.</p></section>
    <section className="doc-section"><h2>Help others</h2><ul className="prose-list">
      <li><strong>Try the release candidate</strong> in a project and tell us what broke or confused you. Start with the <Link to="/migration">upgrade guide</Link>.</li>
      <li><strong>Test with a screen reader or a phone.</strong> The <a href={`${repo}/blob/main/ACCESSIBILITY.md`} target="_blank" rel="noreferrer">steps are written down</a>, and nobody has done them yet.</li>
      <li><strong>Check a translation:</strong> Arabic, German, Spanish, French, Hebrew, Hindi or Tamil.</li>
      <li><strong>Improve a page</strong> that did not help you. A sentence in an issue is enough.</li></ul></section>
    <section className="doc-section"><h2>Write code</h2><p>Read <a href={file('CONTRIBUTING.md')} target="_blank" rel="noreferrer">how to contribute</a> first, and open an issue before large changes. Everybody follows the <a href={file('CODE_OF_CONDUCT.md')} target="_blank" rel="noreferrer">code of conduct</a>.</p></section>
  </article>;
}
