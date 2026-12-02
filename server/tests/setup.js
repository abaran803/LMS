/**
 * Vitest setup file (`setupFiles` in vitest.config.js). It runs before each test file, so these
 * values are in `process.env` before anything imports `src/config`. dotenv never overrides
 * variables that are already set, so a developer's `.env` can't leak into the tests (§12).
 */
import process from 'node:process';

process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';
process.env.API_PREFIX = '/api/v1';
process.env.CORS_ORIGINS = '';
// A separate database, so DB-backed tests never touch dev data (§12). Nothing connects to it
// unless a test does: the pg pool opens connections lazily.
process.env.DATABASE_URL = 'postgresql://lms:lms@localhost:5432/lms_test';
process.env.DB_SSL = 'false';
// Fixed test-only secrets (required by config, at least 32 chars, must differ) and the cheapest
// bcrypt cost, so hashing doesn't slow the tests down (§12).
process.env.JWT_ACCESS_SECRET = 'test-access-secret-0123456789-abcdefghij';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-0123456789-abcdefghij';
process.env.BCRYPT_SALT_ROUNDS = '4';
