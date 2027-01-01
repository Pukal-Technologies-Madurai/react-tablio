import { Link } from 'react-router-dom';
import { repo } from '../components/SiteHeader';

export default function Roadmap() {
  return <article>
    <div className="breadcrumb"><Link to="/docs">Documentation</Link><span>/</span><strong>Roadmap</strong></div>
    <header className="page-heading"><h1>Roadmap</h1><p>What we work on, in order. What is done is in the <Link to="/releases">release notes</Link>, and <Link to="/features">feature coverage</Link> lists what works today.</p></header>
    <section className="doc-section"><h2>Now: version 1.0</h2><p>The API is complete for 1.0. These things are still open:</p><ul className="prose-list">
      <li>Tests by hand with NVDA and VoiceOver, and on real phones.</li>
      <li>Reports from people who use the release candidate in their own projects. <a href={`${repo}/issues`} target="_blank" rel="noreferrer">Tell us what you find.</a></li>
      <li>A review of the seven translations by native speakers.</li>
      <li>Speed measurements on more than one computer.</li></ul></section>
    <section className="doc-section"><h2>Next</h2><ul className="prose-list">
      <li>Merged cells, and several cell ranges at once.</li>
      <li>Your own entries in a menu for cells.</li>
      <li>Excel files with styles and more than one sheet.</li>
      <li>Row heights that follow their content.</li></ul></section>
    <section className="doc-section"><h2>Later</h2><ul className="prose-list">
      <li>Columns made automatically from JSON data.</li>
      <li>Charts with several series.</li>
      <li>Editing without a connection.</li></ul><p>Plans change with what people need. To move something up, open an issue and describe what you are building.</p></section>
  </article>;
}
