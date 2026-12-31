import React, {useEffect, useRef, useState} from 'react';
import {animate, useBrowserLayoutEffect} from './motion.js';
const h = React.createElement;

/** Puts an element in the browser's top layer, so no ancestor can clip it. Older browsers keep position: fixed. */
export const showOnTop = element => {
  try {element?.showPopover?.();} catch {/* Already shown. */}
};

/**
 * A panel beside an element or a point ({x, y}). `anchor` must be a stable function or value while open.
 * onClose receives true when keyboard focus should return to the opener.
 */
export function Popup({open, anchor, token, onClose, className, children, ...props}) {
  const [shown, setShown] = useState(open);
  const ref = useRef(null), content = useRef(children), latest = useRef(null);
  if (open && !shown) setShown(true);
  if (open) content.current = children;
  latest.current = {anchor, onClose};
  useBrowserLayoutEffect(() => {
    if (open || !shown) return;
    const animation = animate(ref.current, [{opacity: 1, transform: 'none'}, {opacity: 0, transform: 'scale(.97)'}], 110, {fill: 'forwards'});
    if (!animation) {setShown(false); return;}
    animation.onfinish = () => setShown(false);
    return () => {animation.onfinish = null; animation.cancel();};
  }, [open, shown]);
  useBrowserLayoutEffect(() => {
    const element = ref.current;
    if (!open || !element) return;
    const target = () => typeof latest.current.anchor === 'function' ? latest.current.anchor() : latest.current.anchor;
    const place = () => {
      const at = target();
      if (!at) return;
      const box = at.getBoundingClientRect?.() ?? {left: at.x, right: at.x, top: at.y, bottom: at.y};
      const {clientWidth: width, clientHeight: height} = document.documentElement;
      const below = height - box.bottom - 12, above = box.top - 12;
      element.style.maxHeight = 'none';
      const up = element.offsetHeight > below && above > below;
      // Start at the opener's start edge, or at its other edge when that leaves too little room.
      const fromRight = box.right - element.offsetWidth, rtl = window.getComputedStyle(element).direction === 'rtl';
      const left = rtl ? (fromRight < 8 ? box.left : fromRight) : box.left + element.offsetWidth > width - 8 ? fromRight : box.left;
      Object.assign(element.style, {maxHeight: `${Math.max(120, up ? above : below)}px`,
        left: `${Math.max(8, Math.min(left, width - element.offsetWidth - 8))}px`,
        top: up ? 'auto' : `${box.bottom + 4}px`, bottom: up ? `${height - box.top + 4}px` : 'auto',
        transformOrigin: `${left < box.left ? 'right' : 'left'} ${up ? 'bottom' : 'top'}`});
    };
    showOnTop(element); place();
    animate(element, [{opacity: 0, transform: 'scale(.96) translateY(-4px)'}, {opacity: 1, transform: 'none'}], 150);
    const outside = event => {
      const at = target();
      if (!element.contains(event.target) && !at?.contains?.(event.target)) latest.current.onClose(false);
    };
    const scrolled = event => {
      if (element.contains(event.target)) return;
      if (target()?.getBoundingClientRect) place(); else latest.current.onClose(false);
    };
    document.addEventListener('pointerdown', outside, true);
    window.addEventListener('scroll', scrolled, true); window.addEventListener('resize', scrolled);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      window.removeEventListener('scroll', scrolled, true); window.removeEventListener('resize', scrolled);
    };
  }, [open, shown, token]);
  useEffect(() => {
    if (open) (ref.current?.querySelector('[data-pg-autofocus]') ?? ref.current)?.focus({preventScroll: true});
  }, [open, shown, token]);
  if (!open && !shown) return null;
  return h('div', {tabIndex: -1, ...props, ref, popover: 'manual', className: `pg-popup ${className}${open ? '' : ' pg-closing'}`,
    onKeyDown: event => {
      // The grid's own shortcuts, and Escape for full screen, must not react to keys used in here.
      event.stopPropagation();
      if (event.key === 'Escape') {event.preventDefault(); onClose(true);}
      else props.onKeyDown?.(event);
    },
    onPaste: event => event.stopPropagation(),
  }, content.current);
}
