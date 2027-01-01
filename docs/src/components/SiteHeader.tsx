import type { ReactNode, Ref } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { cleanPath } from '../seo';
import { ChevronsUpDown, Github, Grid2X2, Search } from 'lucide-react';
import { sitePages } from '../navigation';
import Glass from '../glass/Glass';
import AppearanceMenu from './AppearanceMenu';
import ThemeToggle from './ThemeToggle';
import { packageVersion } from '../version';

export const repo = 'https://github.com/Pukal-Technologies-Madurai/react-tablio';

export default function SiteHeader({ menuButton, searchTrigger, onSearch }: { menuButton: ReactNode; searchTrigger: Ref<HTMLButtonElement>; onSearch: () => void }) {
  const pathname = cleanPath(useLocation().pathname);
  return <Glass as="header" className="topbar">
    {menuButton}
    <Link to="/" className="brand" aria-label="React Tablio home"><span className="brand-icon"><Grid2X2 size={20} strokeWidth={2.5} /></span><span>Tablio</span></Link>
    {/* Archived docs replace this link with their own; see public/v/archive.js. */}
    <span className="version-menu"><Link className="version-button" to={pathname === '/versions' ? '/versions' : `/versions?page=${encodeURIComponent(pathname)}`} aria-label={`v${packageVersion}. Choose another version`}>v{packageVersion}<ChevronsUpDown size={13} /></Link></span>
    <nav className="site-nav" aria-label="Site">{sitePages.map(page => <NavLink key={page.to} to={page.to}>{page.title}</NavLink>)}</nav>
    <div className="topbar-actions">
      <button ref={searchTrigger} className="search-trigger" onClick={onSearch}><Search size={17} /><span>Search documentation…</span><kbd>Ctrl K</kbd></button>
      <AppearanceMenu />
      <ThemeToggle />
      <a href={repo} className="icon-button" target="_blank" rel="noreferrer" aria-label="GitHub" title="GitHub"><Github size={19} /></a>
    </div>
  </Glass>;
}
