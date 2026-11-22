import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/config.js';

describe('loadConfig', () => {
  it('applies development defaults', () => {
    const config = loadConfig({});

    expect(config.PORT).toBe(3000);
    expect(config.COOKIE_SECURE).toBe(false);
    expect(config.SEED_DEMO).toBe(true);
  });

  it('parses provided values', () => {
    const config = loadConfig({ PORT: '4000', COOKIE_SECURE: 'true', SEED_DEMO: 'false' });

    expect(config.PORT).toBe(4000);
    expect(config.COOKIE_SECURE).toBe(true);
    expect(config.SEED_DEMO).toBe(false);
  });

  it('rejects invalid values', () => {
    expect(() => loadConfig({ PORT: 'abc' })).toThrow(/PORT/);
  });
});
