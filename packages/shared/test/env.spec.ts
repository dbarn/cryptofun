import { describe, expect, it } from 'vitest';
import { env, loadEnv } from '../src/env';

describe('environment utilities', () => {
  it('provides defaults when no variables are set', () => {
    expect(env.NODE_ENV).toBeDefined();
    expect(env.PORT).toBeGreaterThan(0);
    expect(env.LOG_LEVEL).toBeDefined();
  });

  it('allows overriding individual values', () => {
    const customPort = 5555;
    const customEnv = loadEnv({ overrides: { PORT: customPort } });

    expect(customEnv.PORT).toBe(customPort);
  });
});
