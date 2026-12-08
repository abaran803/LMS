import { fileURLToPath, URL } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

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
  'services',
  'store',
  'styles',
  'tests',
  'utils',
];

const fromSrc = (path = '') => fileURLToPath(new URL(`./src/${path}`, import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      ...SRC_FOLDERS.map((folder) => ({ find: `@${folder}`, replacement: fromSrc(folder) })),
      { find: '@', replacement: fromSrc() },
    ],
  },
});
