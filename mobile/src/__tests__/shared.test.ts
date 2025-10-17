import { describe, expect, it } from 'vitest';
import { createLogger, env } from '@project/shared';

describe('shared utilities in the mobile workspace', () => {
  it('exposes the environment configuration', () => {
    expect(env.NODE_ENV).toBeDefined();
  });

  it('allows creating a logger instance', () => {
    const logger = createLogger('test');
    expect(logger.level).toBeTypeOf('string');
  });
});
