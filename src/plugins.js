// The public '@tablio/react/plugins' entry point.
export {persistState} from './plugins/persist-state.js';
export {statusBar} from './plugins/status-bar.js';

/** Returns the plugin unchanged. In TypeScript it checks the object and infers its callbacks. */
export const definePlugin = plugin => plugin;
