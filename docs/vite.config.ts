import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

/** Archived versions read this list at run time, so they always know the versions released after them. */
const readJson = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const versionList = () => JSON.stringify({ current: readJson('../package.json').version, versions: readJson('./versions.json') });
const versionListPlugin = {
  name: 'tablio-version-list',
  configureServer(server: import('vite').ViteDevServer) {
    server.middlewares.use('/v/versions.json', (_request, response) => { response.setHeader('Content-Type', 'application/json'); response.end(versionList()); });
  },
  generateBundle(this: { emitFile(file: { type: 'asset'; fileName: string; source: string }): string }) {
    this.emitFile({ type: 'asset', fileName: 'v/versions.json', source: versionList() });
  },
};

export default defineConfig({
  plugins: [react(), versionListPlugin],
  // GitHub Pages serves the site from /<repo>/. Routing uses hashes, so only assets need the prefix.
  base: process.env.DOCS_BASE ?? '/',
  // The linked library has its own dev React. Always use the app's copy.
  resolve: { dedupe: ['react', 'react-dom'] },
  optimizeDeps: { exclude: ['@tablio/react'] },
  server: { fs: { allow: [fileURLToPath(new URL('..', import.meta.url))] } },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    include: ['src/**/*.test.{ts,tsx}'],
    server: { deps: { inline: ['@tablio/react'] } },
  },
});
