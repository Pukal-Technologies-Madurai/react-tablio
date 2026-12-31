import type { ReactNode, Ref } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { cleanPath } from '../seo';
import { ChevronsUpDown, Github, Grid2X2, Moon, Search, Sun } from 'lucide-react';
import { sitePages } from '../navigation';
import { toggleTheme, useTheme } from '../theme';
import { packageVersion } from '../version';

export const repo = 'https://github.com/Pukal-Technologies-Madurai/react-tablio';

export default function SiteHeader({ menuButton, searchTrigger, onSearch }: { menuButton: ReactNode; searchTrigger: Ref<HTMLButtonElement>; onSearch: () => void }) {
  const theme = useTheme(), pathname = cleanPath(useLocation().pathname);
  return <header className="topbar glass">
    {menuButton}
    <Link to="/" className="brand" aria-label="React Tablio home"><span className="brand-icon"><Grid2X2 size={20} strokeWidth={2.5} /></span><span>Tablio</span></Link>
    {/* Archived docs replace this link with their own; see public/v/archive.js. */}
    <span className="version-menu"><Link className="version-button" to={pathname === '/versions' ? '/versions' : `/versions?page=${encodeURIComponent(pathname)}`} aria-label={`v${packageVersion}. Choose another version`}>v{packageVersion}<ChevronsUpDown size={13} /></Link></span>
    <nav className="site-nav" aria-label="Site">{sitePages.map(page => <NavLink key={page.to} to={page.to}>{page.title}</NavLink>)}</nav>
    <div className="topbar-actions">
      <button ref={searchTrigger} className="search-trigger" onClick={onSearch}><Search size={17} /><span>Search documentation…</span><kbd>Ctrl K</kbd></button>
      <button className="icon-button" aria-label="Dark mode" aria-pressed={theme === 'dark'} title={theme === 'dark' ? 'Switch to light' : 'Switch to dark'} onClick={toggleTheme}>{theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}</button>
      <a href={repo} className="icon-button" target="_blank" rel="noreferrer" aria-label="GitHub" title="GitHub"><Github size={19} /></a>
    </div>
  </header>;
}
