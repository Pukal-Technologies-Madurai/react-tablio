import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Check, ChevronDown } from 'lucide-react';
import { packageVersion } from '../version';
import { docsUrl, docsVersions } from '../versions';

export default function VersionMenu() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null);
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  return <div className="version-menu" ref={root}
    onBlur={event => { if (event.relatedTarget && !root.current?.contains(event.relatedTarget as Node)) setOpen(false); }}
    onKeyDown={event => { if (event.key === 'Escape' && open) { setOpen(false); button.current?.focus(); } }}>
    <button ref={button} type="button" className="version-button" aria-expanded={open} aria-controls="version-list"
      aria-label={`Version ${packageVersion}. Choose another version`} onClick={() => setOpen(value => !value)}>v{packageVersion}<ChevronDown size={14} /></button>
    {open && <div className="version-list" id="version-list">
      <ul>{docsVersions.map(item => {
        const current = item.version === packageVersion;
        return <li key={item.version}><a href={docsUrl(item, pathname)} aria-current={current || undefined} onClick={() => setOpen(false)}>
          <span><strong>v{item.version}</strong><small>{item.title}</small></span>{current ? <Check size={15} /> : null}</a></li>;
      })}</ul>
      <Link to="/releases" onClick={() => setOpen(false)}>Release notes</Link>
    </div>}
  </div>;
}
