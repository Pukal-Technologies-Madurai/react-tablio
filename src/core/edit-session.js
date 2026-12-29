import {parseEditorValue} from '../values.js';

/**
 * One cell edit, from the first draft to a commit: parse, validate, then validateAsync with cancellation.
 * `getContext` returns the current {row, column, onCommit, onError, onPendingChange}; `onUpdate` asks the view to render again.
 * A `raw` session keeps values as the editor supplies them instead of reading them from text.
 */
export function createEditSession({value, raw = false, getContext, onUpdate}) {
  const {column} = getContext();
  let pending = null, completed = false;
  const session = {
    draft: raw ? value : column.editor === 'checkbox' ? !!value : String(value ?? ''), error: '', validating: false,
    get pending() {return !!pending;},
    /** Changing the draft makes an in-flight answer irrelevant. */
    change(next) {
      if (pending) session.abort();
      update({draft: next, error: ''});
    },
    /** `origin` is handed to onCommit, with true as a third argument when validateAsync delayed the commit. */
    commit(origin) {
      if (completed || pending) return;
      const context = getContext(), {row, column} = context;
      try {
        const parsed = raw ? session.draft : parseEditorValue(column, session.draft, row);
        const message = column.validate?.(parsed, row);
        if (message) throw new Error(message);
        if (!column.validateAsync) {context.onCommit(parsed, origin, false); completed = true; return;}
        const controller = new AbortController();
        pending = controller; update({error: '', validating: true}); context.onPendingChange?.(true);
        Promise.resolve().then(() => column.validateAsync(parsed, row, {signal: controller.signal})).then(result => {
          if (controller.signal.aborted) return;
          if (result) throw new Error(result);
          settle(); context.onCommit(parsed, origin, true); completed = true;
        }).catch(cause => {if (!controller.signal.aborted) {settle(); fail(cause);}});
      } catch (cause) {fail(cause);}
    },
    cancel() {completed = true;},
    /** Stops a running check without ending the session. */
    abort(silent = false) {
      if (!pending) return;
      pending.abort(); settle(silent);
    },
  };
  function update(patch) {Object.assign(session, patch); onUpdate();}
  function settle(silent) {
    pending = null; session.validating = false;
    if (!silent) onUpdate();
    getContext().onPendingChange?.(false);
  }
  function fail(cause) {update({error: cause instanceof Error ? cause.message : String(cause)}); getContext().onError?.(cause);}
  return session;
}
