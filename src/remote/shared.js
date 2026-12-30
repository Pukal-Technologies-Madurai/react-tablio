/** Abort errors are ordinary Errors in environments without DOMException. */
export function abortError(message = 'The request was aborted') {
  if (typeof DOMException !== 'undefined') return new DOMException(message, 'AbortError');
  return Object.assign(new Error(message), {name: 'AbortError'});
}

export function integer(value, name, minimum = 1) {
  if (!Number.isSafeInteger(value) || value < minimum) throw new RangeError(`${name} must be an integer >= ${minimum}`);
}

export function checkAge(value) {
  if (typeof value !== 'number' || !(value > 0)) throw new RangeError('maxAge must be a positive number of milliseconds');
}

export const toError = error => error instanceof Error ? error : new Error(String(error?.message ?? error));

/** Subscriber exceptions are reported outside the transport lifecycle. */
export function callListeners(listeners) {
  for (const listener of [...listeners]) {
    try { listener(); }
    catch (error) {
      queueMicrotask(() => {
        if (typeof globalThis.reportError === 'function') globalThis.reportError(error);
        else throw error;
      });
    }
  }
}

/** Query data crosses transport boundaries. Function predicates belong in client models. */
export function copyQuery(query) {
  const visit = (value, seen = new Set()) => {
    if (value === null || typeof value === 'string' || typeof value === 'boolean') return;
    if (typeof value === 'number' && Number.isFinite(value)) return;
    if (typeof value !== 'object' || seen.has(value)) throw new TypeError('Datasource query must contain only finite JSON data');
    if (!Array.isArray(value) && Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null) throw new TypeError('Datasource query requires plain JSON objects');
    seen.add(value);
    for (const item of Object.values(value)) visit(item, seen);
    seen.delete(value);
  };
  visit(query);
  return JSON.parse(JSON.stringify(query));
}

export function awaitWithSignal(promise, signal) {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(abortError());
  return new Promise((resolve, reject) => {
    const onAbort = () => { cleanup(); reject(abortError()); };
    const cleanup = () => signal.removeEventListener('abort', onAbort);
    signal.addEventListener('abort', onAbort, {once: true});
    promise.then(value => { cleanup(); resolve(value); }, error => { cleanup(); reject(error); });
  });
}
