/**
 * Prisma CLI config (generate, migrate, studio). Prisma 7 no longer reads `.env` or the
 * `url` in schema.prisma, so the connection URL comes from the app's validated config, which
 * keeps src/config the only reader of `process.env` (§8.1).
 */
import { defineConfig } from 'prisma/config';

import config from './src/config/index.js';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    // Run by `npm run db:seed` (`prisma db seed`). Prisma 7 never runs it automatically.
    seed: 'node prisma/seed.js',
  },
  datasource: {
    url: config.db.url,
  },
});
