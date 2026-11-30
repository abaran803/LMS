import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    // Runs before every test file, so the test env is set before anything imports config (§12).
    setupFiles: ['./tests/setup.js'],
    // `vi.spyOn` / `vi.fn` mocks are restored after each test, so tests can't leak into each other.
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.js'],
      // The Prisma client is generated; `server.js` is the process entry and is never imported.
      exclude: ['src/generated/**', 'src/server.js'],
      reporter: ['text', 'html', 'lcov'],
    },
  },
});
