import { useEffect, useRef, type CSSProperties, type RefObject } from 'react';
import { chosenBackground, glassStrength, onAppearance, useGlassOn } from '../appearance';
import { reducedMotion } from '../hooks';
import { onTheme } from '../theme';
import { onPanes, visibleKeys, visiblePanes } from './Glass';
import { createScene, type SceneState } from './scene';

const sources = import.meta.glob<string>('./backgrounds/*.glsl', { query: '?raw', import: 'default' });
/** The source of a background. Only the one in use is downloaded. */
const load = async (name: string) => (await Promise.all([sources['./backgrounds/shared.glsl'](), sources[`./backgrounds/${name}.glsl`]()])).join('\n');

/** Fills the window behind the page: the classic soft colors, or with the glass effect the scene. */
export default function Backdrop({ strength }: { strength: number }) {
  return <div className="backdrop" style={{ '--strength': strength } as CSSProperties} aria-hidden="true">
    <div>{Array.from({ length: 20 }, (_, index) => <i key={index} />)}</div>
    {useGlassOn() && <SceneCanvas strength={strength} />}
  </div>;
}

/** With less `strength` the drawing is fainter, for pages that are read. It moves with the pointer and the scroll position, and rests when they do. */
function SceneCanvas({ strength }: { strength: number }) {
  const canvas = useRef<HTMLCanvasElement>(null), wanted = useRef(strength), stir = useRef(() => {});
  useEffect(() => { wanted.current = strength; stir.current(); }, [strength]);
  useEffect(() => {
    let stop: (() => void) | undefined, waiting = 0, ended = false;
    const name = chosenBackground();
    load(name).then(source => {
      const made = !ended && createScene(canvas.current!, source);
      if (ended) return;
      if (!made) {
        // No graphics card. The browser would blur every pane with the processor, which makes the whole page slow (glass.css).
        const plain = () => { document.documentElement.dataset.glass = 'plain'; };
        const off = onAppearance(plain);
        plain(); stop = () => { off(); delete document.documentElement.dataset.glass; };
        return;
      }
      const look = () => {
        if (made.waiting()) { waiting = requestAnimationFrame(look); return; }
        const scene = made.start();
        if (scene) stop = run(scene, canvas.current!, wanted, stir, name);
      };
      look();
    }).catch(() => { /* Without the file the page keeps the folds that glass.css draws. */ });
    return () => { ended = true; cancelAnimationFrame(waiting); stop?.(); };
  }, []);
  return <canvas ref={canvas} />;
}

type Scene = NonNullable<ReturnType<NonNullable<ReturnType<typeof createScene>>['start']>>;
/** Keeps the scene in step with the page. Returns what ends it. */
function run(scene: Scene, canvas: HTMLCanvasElement, wanted: RefObject<number>, stir: RefObject<() => void>, shown: string) {
  const root = document.documentElement;
  canvas.classList.add('is-lit');
  root.dataset.scene = 'lit';
  const calm = reducedMotion(), phaseAt = () => .4 + scrollY * .00055, dark = () => root.dataset.theme === 'dark';
  const now: SceneState = { dark: dark(), phase: calm ? .4 : phaseAt(), reveal: calm ? 2 : 0, calm: wanted.current, strength: glassStrength(), x: innerWidth * .72, y: innerHeight * .22 };
  const goal = { x: now.x, y: now.y };
  const draw = () => scene.draw(now, visiblePanes(), visibleKeys());
  let ended = false, frame = 0, last = 0, moving = false, before = 0, frames = 0, slow = 0;
  const step = (time: number) => {
    frame = 0;
    // Weak graphics: when most frames of a scroll come late, the page gives up its blur and lenses (glass.css), not its speed.
    if (moving && time - before < 250) { frames++; if (time - before > 34) slow++; }
    before = time;
    if (frames === 50) { if (slow > 30) root.dataset.glass = 'plain'; frames = slow = 0; }
    // Thirty frames a second are enough for slow light. While the page scrolls the rims have to keep up with it.
    if (!moving && time - last < 30) return wake();
    const passed = Math.min(.05, (time - last) / 1000), pace = passed * 5;
    last = time; moving = false;
    if (!calm) { now.reveal = Math.min(2, now.reveal + passed * .8); now.phase += (phaseAt() - now.phase) * Math.min(1, pace * 2); }
    now.x += (goal.x - now.x) * pace; now.y += (goal.y - now.y) * pace;
    now.calm += calm ? wanted.current - now.calm : (wanted.current - now.calm) * pace;
    now.strength += calm ? glassStrength() - now.strength : (glassStrength() - now.strength) * Math.min(1, pace * 2.4);
    const changing = scene.swap();
    draw();
    if (changing) wake();
    if (calm) return;
    if (Math.abs(glassStrength() - now.strength) > .002 || Math.abs(wanted.current - now.calm) > .002 || now.reveal < 2 || Math.abs(goal.x - now.x) + Math.abs(goal.y - now.y) > 1 || Math.abs(phaseAt() - now.phase) > .0005) wake();
  };
  const wake = () => { if (!frame) frame = requestAnimationFrame(step); };
  const follow = () => { moving = true; wake(); };
  const point = (event: PointerEvent) => { if (calm || event.pointerType === 'touch') return; goal.x = event.clientX; goal.y = event.clientY; wake(); };
  const resize = () => { scene.resize(); draw(); };
  stir.current = wake;
  resize(); wake();
  // The theme changes inside a view transition, which photographs the page, so this one is drawn at once.
  const offTheme = onTheme(() => { now.dark = dark(); draw(); }), offPanes = onPanes(wake);
  const adapt = () => {
    wake();
    const name = chosenBackground();
    if (name === shown) return;
    shown = name;
    load(name).then(source => { if (shown === name && !ended) { scene.change(source); wake(); } }).catch(() => { shown = ''; });
  }, offAppearance = onAppearance(adapt);
  // The reader may have chosen another background while this one was compiled.
  adapt();
  addEventListener('pointermove', point, { passive: true }); addEventListener('scroll', follow, { passive: true }); addEventListener('resize', resize);
  return () => { ended = true; delete root.dataset.scene; cancelAnimationFrame(frame); offTheme(); offPanes(); offAppearance(); removeEventListener('pointermove', point); removeEventListener('scroll', follow); removeEventListener('resize', resize); scene.end(); };
}
