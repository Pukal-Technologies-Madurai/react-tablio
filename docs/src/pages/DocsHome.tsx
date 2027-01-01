import { useState, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import Glass from '../glass/Glass';
import MiniPreview from '../components/MiniPreview';
import { categories } from '../navigation';

/** Moves the highlight on a tile's edge to the pointer. */
function follow(event: PointerEvent<HTMLElement>) {
  const tile = (event.target as Element).closest<HTMLElement>('.tile');
  if (!tile) return;
  const box = tile.getBoundingClientRect();
  tile.style.setProperty('--x', `${event.clientX - box.left}px`);
  tile.style.setProperty('--y', `${event.clientY - box.top}px`);
}

export default function DocsHome() {
  const [query, setQuery] = useState('');
  const words = query.trim().toLowerCase();
  const shown = categories.map(category => ({ ...category, pages: category.pages.filter(page => `${page.title} ${page.text} ${category.title}`.toLowerCase().includes(words)) }))
    .filter(category => category.pages.length);
  return <article className="drawer" onPointerMove={follow}>
    <header className="drawer-head"><div><h1>What do you want to build?</h1><p>Pick a topic. Point at a tile to see what it does.</p></div>
      <label className="drawer-search"><Search size={18} /><span className="visually-hidden">Filter topics</span><input type="search" placeholder="Filter topics" value={query} onChange={event => setQuery(event.target.value)} /></label></header>
    {shown.map(category => <Glass as="section" className="folder" key={category.id} aria-labelledby={`folder-${category.id}`}>
      <div className="folder-name"><h2 id={`folder-${category.id}`}>{category.title}</h2><p>{category.text}</p></div>
      <ul className="tiles">{category.pages.map(page => <li key={page.to}><Link className="tile" to={page.to}>
        <span className="tile-stage"><page.icon size={30} strokeWidth={1.6} /><MiniPreview kind={page.preview} /></span>
        <strong>{page.title}{page.isNew && <span className="nav-new">New</span>}</strong><small>{page.text}</small>
      </Link></li>)}</ul>
    </Glass>)}
    {!shown.length && <p className="drawer-empty" role="status">No topics match “{query}”. Try “filter”, “excel” or “theme”.</p>}
  </article>;
}
