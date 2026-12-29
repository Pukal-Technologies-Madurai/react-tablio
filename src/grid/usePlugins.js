'use client';
import {useEffect, useMemo, useRef} from 'react';
import {EMPTY} from './shared.js';

/** Checks the list, then folds in everything a plugin can change before the grid reads its props. */
export function usePluginProps(plugins = EMPTY, sourceColumns, sourceEditors, sourceFormat) {
  useMemo(() => {
    const names = new Set();
    for (const {name} of plugins) {
      if (typeof name !== 'string' || !name) throw new TypeError('Plugins need a name');
      if (names.has(name)) throw new Error(`Duplicate plugin: ${name}`);
      names.add(name);
    }
  }, [plugins]);
  const columns = useMemo(() => plugins.reduce((list, plugin) => plugin.transformColumns?.(list) ?? list, sourceColumns), [plugins, sourceColumns]);
  // The application's own editors win over a plugin's.
  const editors = useMemo(() => Object.assign({}, ...plugins.map(plugin => plugin.editors), sourceEditors), [plugins, sourceEditors]);
  const getCellFormat = useMemo(() => {
    const formats = [...plugins.map(plugin => plugin.getCellFormat), sourceFormat].filter(Boolean);
    if (formats.length < 2) return formats[0];
    // Later formats win, so the application's own comes last.
    return cell => formats.reduce((result, format) => {
      const next = format(cell);
      return !next ? result : !result ? next : {...result, ...next, style: {...result.style, ...next.style},
        className: [result.className, next.className].filter(Boolean).join(' ') || undefined};
    }, undefined);
  }, [plugins, sourceFormat]);
  return {plugins, columns, editors, getCellFormat};
}

/** Runs `setup` once per plugin name, and reports state changes after the first render. */
export function usePluginEffects(plugins, api, signature) {
  const latest = useRef(null), reported = useRef(null);
  latest.current = plugins;
  const names = JSON.stringify(plugins.map(plugin => plugin.name));
  useEffect(() => {
    const cleanups = latest.current.map(plugin => plugin.setup?.(api));
    return () => {for (const cleanup of cleanups) if (typeof cleanup === 'function') cleanup();};
  }, [names, api]);
  useEffect(() => {
    const first = reported.current === null, changed = reported.current !== signature;
    reported.current = signature;
    if (first || !changed) return;
    for (const plugin of latest.current) plugin.onStateChange?.(api.getState(), api);
  }, [signature, api]);
}
