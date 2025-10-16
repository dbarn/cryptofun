export type LogLevel = "debug" | "info" | "warn" | "error";

const emit = (level: LogLevel, message: string, metadata?: Record<string, unknown>): void => {
  const payload = {
    level,
    message,
    timestamp: new Date().toISOString(),
    ...(metadata ?? {}),
  };
  // eslint-disable-next-line no-console
  console.log(JSON.stringify(payload));
};

export const logger = {
  debug: (message: string, metadata?: Record<string, unknown>) => emit("debug", message, metadata),
  info: (message: string, metadata?: Record<string, unknown>) => emit("info", message, metadata),
  warn: (message: string, metadata?: Record<string, unknown>) => emit("warn", message, metadata),
  error: (message: string, metadata?: Record<string, unknown>) => emit("error", message, metadata),
};
