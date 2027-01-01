import { useEffect, useRef, type ComponentPropsWithoutRef, type ElementType, type RefObject } from 'react';
import { useGlassOn } from '../appearance';
import { attachLens, type LensOptions } from './lens';
import { canRefract, type Pane } from './scene';

/** A small clear piece of glass. */
export const clearLens: LensOptions = { bezel: 24, depth: 26, dispersion: .2 };

const lit = new Set<HTMLElement>(), watchers = new Set<() => void>();
const changed = () => watchers.forEach(watcher => watcher());
let sizes: ResizeObserver | undefined, listening = false, frame = 0, x = 0, y = 0;

/** Small pieces that lie on the panes. They bend the background once more. */
const pieces = '.glass:not(.topbar) :is(.tile-stage,.button:not(.primary),.chips button[aria-pressed=false]),.showcase-head .chips button,.drawer-search';
function onScreen(elements: Iterable<HTMLElement>): Pane[] {
  const panes: Pane[] = [];
  for (const element of elements) {
    const { left, top, width, height } = element.getBoundingClientRect();
    if (width && top < innerHeight && top + height > 0 && left < innerWidth && left + width > 0) panes.push({ left, top, width, height, radius: parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0 });
  }
  return panes;
}
/** The panes on the screen, for the scene behind them. The header is left out: text scrolls under it, so the browser frosts it. */
export const visiblePanes = () => onScreen([...lit].filter(element => element.matches('.glass:not(.topbar)')));
export const visibleKeys = () => onScreen(document.querySelectorAll<HTMLElement>(pieces));
/** Calls back when a pane appears, goes away or changes size. */
export const onPanes = (watcher: () => void) => { watchers.add(watcher); return () => { watchers.delete(watcher); }; };

/** Tells the header and the small pieces where the light is, in their own coordinates. The scene lights the panes. */
function shine() {
  frame = 0;
  // Read all, then write all, so the browser measures once.
  const boxes = [...lit].filter(element => element.matches('.topbar,.lens')).map(element => [element, element.getBoundingClientRect()] as const);
  for (const [element, box] of boxes) {
    if (box.bottom < 0 || box.top > innerHeight) continue;
    element.style.setProperty('--lx', `${Math.round(x - box.left)}px`); element.style.setProperty('--ly', `${Math.round(y - box.top)}px`);
  }
}
function listen() {
  if (listening) return;
  listening = true;
  const wake = () => { frame ||= requestAnimationFrame(shine); };
  addEventListener('pointermove', event => { if (event.pointerType !== 'touch') { x = event.clientX; y = event.clientY; wake(); } }, { passive: true });
  addEventListener('scroll', () => { if (x || y) wake(); }, { passive: true });
}

/** While the glass effect is on: gives an element with the class `glass` or `lens` its light. With `lens` it also bends the page behind it. */
export function useGlass(ref: RefObject<HTMLElement | null>, lens?: LensOptions) {
  const on = useGlassOn();
  useEffect(() => {
    const element = ref.current;
    if (!element || !on) return;
    if (typeof ResizeObserver !== 'undefined') sizes ??= new ResizeObserver(changed);
    lit.add(element); sizes?.observe(element); listen();
    const detach = lens && canRefract() ? attachLens(element, lens) : undefined;
    return () => { lit.delete(element); sizes?.unobserve(element); changed(); detach?.(); };
  }, [ref, lens, on]);
}

/** A pane of glass. */
export default function Glass<T extends ElementType = 'div'>({ as, ref: given, className = '', ...props }: { as?: T; ref?: RefObject<HTMLElement | null>; className?: string } & Omit<ComponentPropsWithoutRef<T>, 'as' | 'ref' | 'className'>) {
  const own = useRef<HTMLElement>(null), ref = given ?? own, Tag: ElementType = as ?? 'div';
  useGlass(ref);
  return <Tag ref={ref} className={`glass ${className}`} {...props} />;
}
