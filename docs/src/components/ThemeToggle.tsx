import { useRef, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { clearLens, useGlass } from '../glass/Glass';
import { toggleTheme, useTheme } from '../theme';

const lens = { ...clearLens, bezel: 13, depth: 12 };

/** A glass thumb slides over the two signs. On the way the sun in it is eclipsed and comes out as the moon. */
export default function ThemeToggle() {
  const theme = useTheme(), thumb = useRef<HTMLSpanElement>(null), [used, setUsed] = useState(false);
  useGlass(thumb, lens);
  return <button className={`theme-toggle ${used ? 'is-used' : ''}`} aria-label="Dark mode" aria-pressed={theme === 'dark'} title={theme === 'dark' ? 'Switch to light' : 'Switch to dark'}
    onClick={event => { setUsed(true); toggleTheme(event.currentTarget); }}>
    <Sun size={15} /><Moon size={14} />
    <span className="theme-thumb lens" ref={thumb}><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <mask id="eclipse"><rect width="24" height="24" fill="#fff" /><circle className="eclipse-shadow" cx="12" cy="12" r="6.4" fill="#000" /></mask>
      <g className="eclipse-rays" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">{[0, 45, 90, 135, 180, 225, 270, 315].map(angle => <path key={angle} d="M12 2.6v2" transform={`rotate(${angle} 12 12)`} />)}</g>
      <circle className="eclipse-ring" cx="12" cy="12" r="6" fill="none" stroke="currentColor" strokeWidth=".9" />
      <circle cx="12" cy="12" r="5.6" fill="currentColor" mask="url(#eclipse)" />
    </svg></span>
  </button>;
}
