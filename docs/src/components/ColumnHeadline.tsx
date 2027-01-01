import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { MoveHorizontal } from 'lucide-react';
import { clearLens, useGlass } from '../glass/Glass';
import { reducedMotion } from '../hooks';

/** The handle: a clear drop that bends the letters under it. */
const loupe = { ...clearLens, bezel: 34, depth: 34, dispersion: .12 };

const lines = [['Tables', 'people'], ['want to', 'read.']];
const min = 34, max = 66, rest = 53;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** A headline laid out as a two-column table. The type is a variable font, so its letters widen with their column. */
export default function ColumnHeadline() {
  const table = useRef<HTMLDivElement>(null);
  const [split, setSplit] = useState(rest);
  const [dragging, setDragging] = useState(false);
  const touched = useRef(false);
  const grip = useRef<HTMLSpanElement>(null);
  useGlass(table);
  useGlass(grip, loupe);

  function fit() {
    // Measure all words at both ends of the width axis, then choose the width that fills each cell.
    const words = [...table.current?.querySelectorAll<HTMLElement>('[data-word]') ?? []];
    const measure = (stretch: number) => { words.forEach(word => { word.style.fontStretch = `${stretch}%`; word.style.transform = 'none'; }); return words.map(word => word.offsetWidth); };
    const narrow = measure(62), wide = measure(125), room = words.map(word => word.parentElement!.clientWidth - parseFloat(getComputedStyle(word.parentElement!).paddingLeft) * 2);
    const chosen = words.map((_, index) => wide[index] > narrow[index] ? clamp(62 + (room[index] - narrow[index]) / (wide[index] - narrow[index]) * 63, 62, 125) : 100);
    words.forEach((word, index) => { word.style.fontStretch = `${chosen[index]}%`; });
    const widths = words.map(word => word.offsetWidth);
    words.forEach((word, index) => { if (widths[index]) word.style.transform = `scaleX(${clamp(room[index] / widths[index], .7, 1.15)})`; });
  }
  useLayoutEffect(fit, [split]);
  useEffect(() => {
    document.fonts?.ready.then(fit);
    // On a slow connection the font can still arrive after `ready`, when its style sheet is the late part.
    document.fonts?.addEventListener?.('loadingdone', fit);
    window.addEventListener('resize', fit);
    return () => { document.fonts?.removeEventListener?.('loadingdone', fit); window.removeEventListener('resize', fit); };
  }, []);
  // One slow resize on arrival shows that the edge moves.
  useEffect(() => {
    if (reducedMotion() || !window.requestAnimationFrame) return;
    let frame = 0, start = 0;
    const step = (now: number) => {
      start ||= now;
      const t = Math.min(1, (now - start) / 2200);
      if (touched.current) return;
      setSplit(rest - Math.sin(t * Math.PI * 2) * 13 * (1 - t * .4));
      if (t < 1) frame = requestAnimationFrame(step); else setSplit(rest);
    };
    const timer = setTimeout(() => { frame = requestAnimationFrame(step); }, 500);
    return () => { clearTimeout(timer); cancelAnimationFrame(frame); };
  }, []);

  const move = (value: number) => { touched.current = true; setSplit(clamp(value, min, max)); };
  function onPointerMove(event: PointerEvent) {
    if (!dragging) return;
    const box = table.current!.getBoundingClientRect();
    move((event.clientX - box.left) / box.width * 100);
  }
  function onKeyDown(event: KeyboardEvent) {
    const next = { ArrowLeft: split - 3, ArrowRight: split + 3, Home: min, End: max }[event.key];
    if (next !== undefined) { event.preventDefault(); move(next); }
  }
  return <div className="headline glass" ref={table} style={{ gridTemplateColumns: `${split}fr ${100 - split}fr` }}>
    <h1 className="visually-hidden">Tables people want to read.</h1>
    {lines.flat().map(word => <span className="headline-cell" key={word} aria-hidden="true"><span data-word>{word}</span></span>)}
    <div className={`headline-handle ${dragging ? 'is-dragging' : ''}`} style={{ left: `${split}%` }} role="separator" aria-orientation="vertical" tabIndex={0}
      aria-label="Resize the headline columns" aria-valuemin={min} aria-valuemax={max} aria-valuenow={Math.round(split)}
      onKeyDown={onKeyDown} onPointerMove={onPointerMove} onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); touched.current = true; setDragging(true); }}
      onPointerUp={() => setDragging(false)} onPointerCancel={() => setDragging(false)}><span className="lens" ref={grip}><MoveHorizontal /></span></div>
  </div>;
}
