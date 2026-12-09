import { fileURLToPath, URL } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// Keep in step with "paths" in jsconfig.json.
const SRC_FOLDERS = [
  'assets',
  'components',
  'config',
  'constants',
  'core',
  'helpers',
  'hooks',
  'layouts',
  'pages',
  'routes',
  'schemas',
  'services',
  'store',
  'styles',
  'tests',
  'utils',
];

const fromSrc = (path = '') => fileURLToPath(new URL(`./src/${path}`, import.meta.url));

// In dev, a same-origin VITE_API_BASE_URL (e.g. "/api/v1") is forwarded to the API server, so
// the browser never makes a cross-origin call. An absolute URL is called directly (needs CORS).
const createApiProxy = (env) => {
  const apiPath = env.VITE_API_BASE_URL?.trim();
  if (!apiPath?.startsWith('/')) return undefined;

  const target = env.API_PROXY_TARGET?.trim();
  if (!target) {
    throw new Error(
      'API_PROXY_TARGET must be set when VITE_API_BASE_URL is a path (see .env.example)',
    );
  }
  return { [apiPath]: { target, changeOrigin: true } };
};

export default defineConfig(({ command, mode }) => {
  // '' loads every variable, not only VITE_*, for use here; only VITE_* reach the bundle.
  const env = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)), '');

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: [
        ...SRC_FOLDERS.map((folder) => ({ find: `@${folder}`, replacement: fromSrc(folder) })),
        { find: '@', replacement: fromSrc() },
      ],
    },
    server: {
      proxy: command === 'serve' ? createApiProxy(env) : undefined,
    },
  };
});
