import { useState, type CSSProperties } from 'react';
import { Droplet, Droplets } from 'lucide-react';
import { backgrounds, setBackground, setGlass, strongest, useBackground, useGlassLevel, weakest, type Background } from '../appearance';
import { useTheme } from '../theme';

/** One slider for the strength of the glass, as for the volume of a computer, and the picture behind it. */
export default function AppearanceMenu() {
  const level = useGlassLevel(), background = useBackground(), theme = useTheme(), off = level === weakest;
  // The pictures are loaded when the menu opens for the first time.
  const [opened, setOpened] = useState(false);
  return <>
    <button className="icon-button appearance-button" aria-label="Glass effect" title="Glass effect" popoverTarget="appearance"><Droplet size={19} /></button>
    <div id="appearance" className="appearance" popover="auto" role="dialog" aria-label="Glass effect" onToggle={event => { if (event.newState === 'open') setOpened(true); }}>
      <label htmlFor="glass-level">Glass effect</label>
      <div className="strength">
        <Droplets size={20} aria-hidden="true" />
        <input id="glass-level" type="range" min={weakest} max={strongest} value={level} aria-describedby="glass-hint" aria-valuetext={off ? `${level}, off` : String(level)}
          style={{ '--at': `${(level - weakest) / (strongest - weakest) * 100}%` } as CSSProperties} onChange={event => setGlass(event.target.valueAsNumber)} />
        <output htmlFor="glass-level">{level}</output>
      </div>
      <p id="glass-hint">1 is off. A higher number makes the glass clearer and bends the background more.</p>
      <fieldset className="grounds" disabled={off}>
        <legend>Background</legend>
        <p>{off ? 'Raise the glass effect to choose a background.' : 'Choose the picture behind the glass.'}</p>
        <div>{opened && (Object.entries(backgrounds) as [Background, string][]).map(([id, name]) => <label key={id}>
          <input type="radio" name="background" value={id} checked={id === background} onChange={() => setBackground(id)} />
          <img src={`${import.meta.env.BASE_URL}backgrounds/${id}-${theme}.webp`} alt="" width={240} height={150} />
          <span>{name}</span>
        </label>)}</div>
      </fieldset>
    </div>
  </>;
}
