import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Grid2X2, Menu, Search, X } from 'lucide-react';
import Landing from './pages/Landing';
import DocsHome from './pages/DocsHome';
import Showcase from './pages/Showcase';
import Versions from './pages/Versions';
import GettingStarted from './pages/GettingStarted';
import ApiReference from './pages/ApiReference';
import ExamplePage from './pages/ExamplePage';
import NotFound from './pages/NotFound';
import FeatureCoverage from './pages/FeatureCoverage';
import Playground from './pages/Playground';
import Theming from './pages/Theming';
import Accessibility from './pages/Accessibility';
import Integrations from './pages/Integrations';
import ThemeBuilder from './pages/ThemeBuilder';
import Performance from './pages/Performance';
import Components from './pages/Components';
import Comparison from './pages/Comparison';
import Migration from './pages/Migration';
import Roadmap from './pages/Roadmap';
import Community from './pages/Community';
import Releases, { ReleasePage } from './pages/Releases';
import Glass from './glass/Glass';
import Backdrop from './glass/Backdrop';
import SiteHeader, { repo } from './components/SiteHeader';
import { categories, categoryOf, sitePages } from './navigation';
import { applyMeta, cleanPath } from './seo';

const searchable = [
  ...sitePages.map(page => ({ ...page, text: '', icon: Grid2X2, group: 'Site' })),
  ...categories.flatMap(category => category.pages.map(page => ({ ...page, group: category.title }))),
];

export default function App() {
  const pathname = cleanPath(useLocation().pathname);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const searchDialog = useRef<HTMLDialogElement>(null);
  const searchTrigger = useRef<HTMLButtonElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const main = useRef<HTMLElement>(null);
  const shownPath = useRef(pathname);
  // Pages that belong to a category show its menu. The landing page and the galleries use the full width.
  const category = pathname === '/versions' ? undefined : categoryOf(pathname);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
    applyMeta(pathname);
    window.scrollTo({ top: 0 });
    if (shownPath.current !== pathname) { document.documentElement.dataset.moved = ''; main.current?.focus({ preventScroll: true }); }
    shownPath.current = pathname;
  }, [pathname]);
  useEffect(() => {
    if (searchOpen) { searchDialog.current?.showModal(); searchInput.current?.focus(); }
    else searchDialog.current?.close();
  }, [searchOpen]);
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault(); setSearchOpen(open => !open);
      }
      if (event.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);
  const results = searchable.filter(page => `${page.title} ${page.group} ${page.text}`.toLowerCase().includes(query.trim().toLowerCase()));

  return <div className={`site ${pathname === '/' ? 'is-landing' : ''} ${category ? 'has-sidebar' : ''}`}>
    <a className="skip-link" href="#main" onClick={event => { event.preventDefault(); main.current?.focus(); }}>Skip to content</a>
    <Backdrop strength={pathname === '/' ? 1 : category ? .34 : .62} />
    <SiteHeader searchTrigger={searchTrigger} onSearch={() => { setQuery(''); setSearchOpen(true); }}
      menuButton={<button className="icon-button mobile-menu" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} aria-controls="sidebar" onClick={() => setMenuOpen(open => !open)}>{menuOpen ? <X /> : <Menu />}</button>} />
    {menuOpen && <button className="sidebar-backdrop" aria-label="Close navigation overlay" onClick={() => setMenuOpen(false)} />}
    <Glass as="aside" className={`sidebar ${menuOpen ? 'is-open' : ''}`} id="sidebar"><div className="sidebar-scroll">
      <nav className="sidebar-site" aria-label="Site menu">{sitePages.map(page => <NavLink key={page.to} to={page.to}>{page.title}</NavLink>)}</nav>
      {category && <nav aria-label="Documentation navigation">
        <Link className="sidebar-back" to="/docs"><ArrowLeft size={16} />All topics</Link>
        <h2>{category.title}</h2>
        <div className="nav-group">{category.pages.map(page => <NavLink key={page.to} to={page.to}><page.icon size={16} /><span>{page.title}</span>{page.isNew && <span className="nav-new">New</span>}</NavLink>)}</div>
      </nav>}
    </div></Glass>
    <div className="workspace"><main ref={main} id="main" tabIndex={-1}><Routes>
      <Route path="/" element={<Landing />} /><Route path="/docs" element={<DocsHome />} /><Route path="/showcase" element={<Showcase />} /><Route path="/versions" element={<Versions />} />
      <Route path="/getting-started" element={<GettingStarted />} /><Route path="/api" element={<ApiReference />} /><Route path="/features" element={<FeatureCoverage />} /><Route path="/playground" element={<Playground />} />
      <Route path="/releases" element={<Releases />} /><Route path="/releases/:version" element={<ReleasePage />} /><Route path="/integrations" element={<Integrations />} /><Route path="/theming" element={<Theming />} /><Route path="/accessibility" element={<Accessibility />} />
      <Route path="/components" element={<Components />} /><Route path="/comparison" element={<Comparison />} /><Route path="/migration" element={<Migration />} /><Route path="/roadmap" element={<Roadmap />} /><Route path="/community" element={<Community />} />
      <Route path="/themes" element={<ThemeBuilder />} /><Route path="/performance" element={<Performance />} /><Route path="/examples/:id" element={<ExamplePage />} /><Route path="*" element={<NotFound />} /></Routes>
      <footer className="footer"><span>React Tablio, MIT licensed</span>
        <nav aria-label="Footer"><Link to="/docs">Documentation</Link><Link to="/showcase">Themed tables</Link><Link to="/releases">Release notes</Link><a href={repo} target="_blank" rel="noreferrer">GitHub</a></nav></footer>
    </main></div>
    <dialog className="search-dialog glass" ref={searchDialog} onCancel={() => setSearchOpen(false)} onClose={() => { setSearchOpen(false); searchTrigger.current?.focus(); }} onClick={event => { if (event.target === event.currentTarget) setSearchOpen(false); }} aria-label="Search documentation">
      <div className="search-dialog-input"><Search size={22} /><input ref={searchInput} aria-label="Search pages" placeholder="Find an example or guide…" value={query} onChange={event => setQuery(event.target.value)} /><button className="icon-button" aria-label="Close search" onClick={() => setSearchOpen(false)}><X size={20} /></button></div>
      <div className="search-results">{results.length ? results.map(page => <Link key={page.to} to={page.to} onClick={() => setSearchOpen(false)}><page.icon size={18} /><span>{page.title}<small>{page.group}</small></span><ChevronRight size={16} /></Link>) : <p>No pages found. Try “editing” or “filtering”.</p>}</div>
      <div className="search-hint"><kbd>Tab</kbd> to navigate <kbd>Enter</kbd> to open <kbd>Esc</kbd> to close</div>
    </dialog>
  </div>;
}
