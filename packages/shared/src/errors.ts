import { LoggerInstance, logger as defaultLogger } from './logger';

export interface AppErrorOptions extends ErrorOptions {
  statusCode?: number;
  details?: Record<string, unknown>;
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;

  constructor(message: string, options: AppErrorOptions = {}) {
    super(message, options);
    this.name = 'AppError';
    this.statusCode = options.statusCode ?? 500;
    this.details = options.details;
  }
}

export const isAppError = (error: unknown): error is AppError => error instanceof AppError;

export const toError = (error: unknown): Error => {
  if (error instanceof Error) {
    return error;
  }

  if (typeof error === 'string') {
    return new Error(error);
  }

  return new Error(JSON.stringify(error, null, 2));
};

export const handleError = (error: unknown, log: LoggerInstance = defaultLogger): void => {
  const normalized = toError(error);

  if (isAppError(normalized)) {
    log.error(`AppError: ${normalized.message}`, {
      statusCode: normalized.statusCode,
      details: normalized.details,
      stack: normalized.stack
    });
    return;
  }

  log.error(normalized);
};
