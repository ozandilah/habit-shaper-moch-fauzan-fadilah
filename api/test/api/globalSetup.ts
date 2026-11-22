import { execSync } from 'node:child_process';

/**
 * Points Prisma at the test database and applies migrations before any test file runs.
 * Refuses to run against a database whose name does not end in `_test`.
 */
export default function setup(): void {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    throw new Error('TEST_DATABASE_URL is not set. Run: docker compose run --rm api npm run test:integration');
  }
  if (!new URL(url).pathname.endsWith('_test')) {
    throw new Error(`Refusing to run integration tests against a non-test database: ${new URL(url).pathname}`);
  }

  process.env.DATABASE_URL = url;
  execSync('npx prisma migrate deploy', { stdio: 'inherit', env: process.env });
}
