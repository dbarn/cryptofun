import { env } from './env';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const levelWeights: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40
};

const consoleWriters: Record<LogLevel, (...args: unknown[]) => void> = {
  debug: typeof console.debug === 'function' ? console.debug.bind(console) : console.log.bind(console),
  info: typeof console.info === 'function' ? console.info.bind(console) : console.log.bind(console),
  warn: typeof console.warn === 'function' ? console.warn.bind(console) : console.log.bind(console),
  error: typeof console.error === 'function' ? console.error.bind(console) : console.log.bind(console)
};

export interface LoggerOptions {
  context?: string;
  level?: LogLevel;
}

export interface LoggerInstance {
  readonly level: LogLevel;
  debug(message: unknown, ...meta: unknown[]): void;
  info(message: unknown, ...meta: unknown[]): void;
  warn(message: unknown, ...meta: unknown[]): void;
  error(message: unknown, ...meta: unknown[]): void;
  child(context: string, options?: Partial<LoggerOptions>): LoggerInstance;
  setLevel(level: LogLevel): void;
}

class ConsoleLogger implements LoggerInstance {
  private currentLevel: LogLevel;
  private readonly context?: string;

  constructor(options: LoggerOptions = {}) {
    this.context = options.context;
    this.currentLevel = options.level ?? env.LOG_LEVEL;
  }

  get level(): LogLevel {
    return this.currentLevel;
  }

  setLevel(level: LogLevel): void {
    this.currentLevel = level;
  }

  child(context: string, options: Partial<LoggerOptions> = {}): LoggerInstance {
    const combinedContext = this.context ? `${this.context}:${context}` : context;
    return new ConsoleLogger({
      context: combinedContext,
      level: options.level ?? this.currentLevel
    });
  }

  debug(message: unknown, ...meta: unknown[]): void {
    this.write('debug', message, meta);
  }

  info(message: unknown, ...meta: unknown[]): void {
    this.write('info', message, meta);
  }

  warn(message: unknown, ...meta: unknown[]): void {
    this.write('warn', message, meta);
  }

  error(message: unknown, ...meta: unknown[]): void {
    this.write('error', message, meta);
  }

  private shouldLog(level: LogLevel): boolean {
    return levelWeights[level] >= levelWeights[this.currentLevel];
  }

  private write(level: LogLevel, message: unknown, meta: unknown[]): void {
    if (!this.shouldLog(level)) {
      return;
    }

    const writer = consoleWriters[level] ?? console.log.bind(console);
    const args = this.context ? [`[${this.context}]`, message, ...meta] : [message, ...meta];
    writer(...args);
  }
}

export const createLogger = (context?: string, options: LoggerOptions = {}): LoggerInstance => {
  const resolvedOptions: LoggerOptions = {
    ...options,
    context: context ?? options.context
  };

  return new ConsoleLogger(resolvedOptions);
};

export const logger = createLogger();
