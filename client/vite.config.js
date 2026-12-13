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

// The API base every test runs with. MSW handlers build their URLs on it with apiUrl().
const TEST_API_BASE_URL = '/api/v1';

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

// The dev sign-in accounts' passwords belong in .env.development.local, which `vite build` never
// loads. Set anywhere a build reads them (e.g. .env), Vite would bundle them, so refuse.
const assertNoDevAccounts = (env) => {
  const found = Object.keys(env).filter((key) => key.startsWith('VITE_DEV_') && env[key].trim());
  if (found.length > 0) {
    throw new Error(
      `${found.join(', ')} must not be set for a build: move them to .env.development.local`,
    );
  }
};

export default defineConfig(({ command, mode }) => {
  // '' loads every variable, not only VITE_*, for use here; only VITE_* reach the bundle.
  const env = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)), '');
  if (command === 'build') assertNoDevAccounts(env);

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: [
        ...SRC_FOLDERS.map((folder) => ({ find: `@${folder}`, replacement: fromSrc(folder) })),
        { find: '@', replacement: fromSrc() },
      ],
    },
    server: {
      // Vitest also runs as 'serve', but its requests are mocked (MSW), so it needs no proxy.
      proxy: command === 'serve' && mode !== 'test' ? createApiProxy(env) : undefined,
    },
    test: {
      environment: 'jsdom',
      include: ['src/tests/**/*.test.{js,jsx}'],
      setupFiles: ['src/tests/support/setup.js'],
      // A fixed env, so tests never depend on a developer's .env.
      env: { VITE_API_BASE_URL: TEST_API_BASE_URL },
      // Each test's own mocks and spies are undone after it.
      restoreMocks: true,
      // The suite has no tests yet; `npm test` must still pass (e.g. in CI).
      passWithNoTests: true,
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{js,jsx}'],
        // Generated shadcn/ui primitives, entry files and the test code itself.
        exclude: ['src/core/ui/**', 'src/main.jsx', 'src/tests/**'],
      },
    },
  };
});
