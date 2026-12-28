import {useEffect, useLayoutEffect} from 'react';

/** Layout effects warn during server rendering, where there is nothing to measure. */
export const useBrowserLayoutEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect;

const running = new WeakMap();

/** Returns null when the browser cannot animate or the user asked for less motion. */
export function animate(element, frames, duration = 200, options) {
  if (!element?.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return null;
  return element.animate(frames, {duration, easing: 'cubic-bezier(.2, 0, 0, 1)', ...options});
}

/**
 * Elements are already in their new place; each {element, dx, dy} plays from where it used to be.
 * One that is still moving continues from its current position. `fade` marks elements that just appeared.
 */
export function slide(moves) {
  // Read every position before writing any animation, so the browser computes styles once.
  const plans = moves.filter(move => move.fade || move.dx || move.dy).map(({element, dx = 0, dy = 0, fade}) => {
    const active = running.get(element);
    if (active?.playState !== 'running' || typeof DOMMatrixReadOnly === 'undefined') return {element, dx, dy, fade};
    const offset = new DOMMatrixReadOnly(getComputedStyle(element).transform);
    return {element, active, dx: dx + offset.m41, dy: dy + offset.m42, fade};
  });
  for (const {element, active, dx, dy, fade} of plans) {
    active?.cancel();
    const animation = animate(element, fade ? [{opacity: 0}, {opacity: 1}] : [{transform: `translate(${dx}px, ${dy}px)`}, {transform: 'none'}]);
    if (animation) running.set(element, animation);
  }
}
