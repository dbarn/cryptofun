import { describe, expect, it, vi } from 'vitest';
import { AppError, handleError } from '../src/errors';
import type { LoggerInstance } from '../src/logger';

describe('AppError', () => {
  it('stores the provided status code and details', () => {
    const error = new AppError('Not Found', {
      statusCode: 404,
      details: { resource: 'example' }
    });

    expect(error.statusCode).toBe(404);
    expect(error.details).toEqual({ resource: 'example' });
  });
});

describe('handleError', () => {
  it('logs structured information for AppError instances', () => {
    const error = new AppError('Failure', { statusCode: 400 });
    const logger: LoggerInstance = {
      level: 'debug',
      setLevel: vi.fn(),
      child: vi.fn().mockReturnThis(),
      debug: vi.fn(),
      info: vi.fn(),
      warn: vi.fn(),
      error: vi.fn()
    };

    handleError(error, logger);

    expect(logger.error).toHaveBeenCalledWith('AppError: Failure', {
      statusCode: 400,
      details: undefined,
      stack: error.stack
    });
  });
});
