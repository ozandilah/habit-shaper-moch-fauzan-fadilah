import { defineConfig } from 'vitest/config';

// API integration tests: run against a real MySQL test database (TEST_DATABASE_URL).
// Files share one database, so they run one at a time.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/api/**/*.test.ts'],
    globalSetup: ['test/api/globalSetup.ts'],
    fileParallelism: false,
  },
});
