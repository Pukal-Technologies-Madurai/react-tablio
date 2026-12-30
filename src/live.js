import {mergeTransactions} from './core/transactions.js';

/**
 * Keeps rows up to date from a WebSocket. Messages are joined into one change per `batchMs`, a lost connection is
 * opened again with growing pauses, and afterwards the target is refreshed, because messages were missed meanwhile.
 */
export function connectLiveUpdates({url, protocols, createSocket = () => new WebSocket(url, protocols), target, getRowId,
  parse = data => JSON.parse(data), onOpen, onStatus, onError, batchMs = 100, maxBuffered = 5000, minDelay = 500, maxDelay = 30000}) {
  if (typeof target?.applyTransaction !== 'function') throw new TypeError('target must have applyTransaction');
  if (typeof getRowId !== 'function') throw new TypeError('getRowId is required');
  if (![batchMs, minDelay, maxDelay, maxBuffered].every(value => Number.isFinite(value) && value >= 0)) throw new RangeError('Live update timings must be nonnegative numbers');
  let socket = null, status = 'closed', attempt = 0, opened = false, openedAt = 0, closed = false;
  let buffer = [], buffered = 0, flushTimer, retryTimer;
  const setStatus = next => { if (next !== status) { status = next; onStatus?.(next); } };
  const report = error => { if (onError) onError(error); else queueMicrotask(() => { throw error; }); };
  const flush = () => {
    clearTimeout(flushTimer); flushTimer = undefined;
    if (!buffer.length) return;
    const waiting = buffer;
    buffer = []; buffered = 0;
    try { target.applyTransaction(waiting.length === 1 ? waiting[0] : mergeTransactions(waiting, getRowId)); }
    catch (error) { report(error); }
  };
  const push = transaction => {
    if (!transaction) return;
    for (const item of Array.isArray(transaction) ? transaction : [transaction]) {
      buffer.push(item);
      for (const list of [item.add, item.update, item.patch, item.upsert, item.remove]) buffered += list?.length ?? 0;
    }
    if (!batchMs || buffered >= maxBuffered) flush();
    else flushTimer ??= setTimeout(flush, batchMs);
  };
  const connect = () => {
    clearTimeout(retryTimer);
    setStatus(opened ? 'reconnecting' : 'connecting');
    const current = createSocket();
    socket = current;
    // An event of a socket that was replaced must not touch the new connection.
    const listen = (type, handler) => current.addEventListener(type, event => { if (socket === current) handler(event); });
    listen('open', () => {
      openedAt = Date.now();
      setStatus('open');
      try { onOpen?.(current); if (opened) target.refresh?.(); } catch (error) { report(error); }
      opened = true;
    });
    listen('message', event => {
      attempt = 0;
      try { push(parse(event.data)); } catch (error) { report(error); }
    });
    listen('close', () => {
      socket = null;
      // A server that accepts and drops every connection must not be called without pause.
      if (openedAt && Date.now() - openedAt > 10000) attempt = 0;
      openedAt = 0;
      retry();
    });
  };
  const retry = () => {
    if (closed) return;
    setStatus('reconnecting');
    // The random part keeps many clients from returning at the same moment.
    const delay = Math.min(maxDelay, minDelay * 2 ** attempt++) * (0.5 + Math.random() / 2);
    retryTimer = setTimeout(() => { try { connect(); } catch (error) { report(error); retry(); } }, delay);
  };
  connect();
  return {
    getStatus: () => status,
    /** Returns false while there is no open connection. */
    send(message) {
      if (status !== 'open') return false;
      socket.send(typeof message === 'string' ? message : JSON.stringify(message));
      return true;
    },
    /** Adds changes from another place, such as polling or server-sent events, to the same batches. */
    push, flush,
    close() {
      if (closed) return;
      closed = true;
      clearTimeout(retryTimer); clearTimeout(flushTimer);
      buffer = [];
      const current = socket;
      socket = null;
      current?.close();
      setStatus('closed');
    },
  };
}
