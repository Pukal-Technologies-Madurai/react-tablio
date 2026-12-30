'use client';
import React, {useCallback, useEffect, useSyncExternalStore} from 'react';
const h = React.createElement;

/** The contents of a detail panel that loads its own data, from createDetailLoader. */
export function RemoteDetail({loader, id, row, children, renderLoading, renderError, loadingText = 'Loading…', retryText = 'Retry'}) {
  const subscribe = useCallback(listener => loader.subscribe(id, listener), [loader, id]);
  const read = () => loader.peek(id);
  const entry = useSyncExternalStore(subscribe, read, read), status = entry?.status;
  const load = force => {loader.load(id, row, {force}).catch(() => {});};
  // load() returns at once for a cached record that is still fresh. A failed one waits for the retry button.
  useEffect(() => {if (status !== 'error') load(false);}, [loader, id, status === undefined || status === 'stale']);
  if (status === 'error') {
    const retry = () => load(true);
    return renderError ? renderError({error: entry.error, retry}) : h('div', {role: 'alert', className: 'pg-detail-state'}, entry.error.message, ' ',
      h('button', {type: 'button', onClick: retry}, retryText));
  }
  if (entry === undefined || (entry.data === undefined && status !== 'ready')) return renderLoading ? renderLoading() : h('div', {role: 'status', className: 'pg-detail-state'}, loadingText);
  return h('div', {className: 'pg-detail-content', 'aria-busy': status !== 'ready'}, children({data: entry.data, reload: () => load(true)}));
}
