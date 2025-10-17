import { AppError, AppErrorOptions, toError } from '@project/shared';
import type { AgentErrorPayload } from '@project/shared';

export interface AgentErrorOptions extends AppErrorOptions {
  agent: string;
  code: string;
  retryable?: boolean;
}

export class AgentError extends AppError {
  public readonly agent: string;
  public readonly code: string;
  public readonly retryable: boolean;

  constructor(message: string, options: AgentErrorOptions) {
    super(message, options);
    this.name = 'AgentError';
    this.agent = options.agent;
    this.code = options.code;
    this.retryable = options.retryable ?? false;
  }

  toPayload(): AgentErrorPayload {
    return {
      agent: this.agent,
      code: this.code,
      message: this.message,
      retryable: this.retryable,
      statusCode: this.statusCode,
      details: this.details
    };
  }
}

export const isAgentError = (error: unknown): error is AgentError => error instanceof AgentError;

export interface NormalizeAgentErrorOptions {
  agent: string;
  code?: string;
  message?: string;
  retryable?: boolean;
  statusCode?: number;
  details?: Record<string, unknown>;
}

export const normalizeAgentError = (error: unknown, options: NormalizeAgentErrorOptions): AgentError => {
  if (isAgentError(error)) {
    return error;
  }

  if (error instanceof AppError) {
    return new AgentError(error.message, {
      agent: options.agent,
      code: options.code ?? 'APP_ERROR',
      retryable: options.retryable ?? false,
      statusCode: options.statusCode ?? error.statusCode,
      details: {
        ...error.details,
        ...options.details
      },
      cause: error.cause
    });
  }

  const normalized = toError(error);

  return new AgentError(options.message ?? normalized.message, {
    agent: options.agent,
    code: options.code ?? 'UNKNOWN_ERROR',
    retryable: options.retryable ?? false,
    statusCode: options.statusCode,
    details: {
      ...options.details,
      causeName: normalized.name
    },
    cause: normalized
  });
};

export const agentErrorFromPayload = (payload: AgentErrorPayload): AgentError =>
  new AgentError(payload.message, {
    agent: payload.agent,
    code: payload.code,
    retryable: payload.retryable,
    statusCode: payload.statusCode,
    details: payload.details
  });
