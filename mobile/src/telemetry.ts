import * as Sentry from "@sentry/react-native";
import type { Scope } from "@sentry/react-native";

export interface TelemetryConfig {
  dsn?: string;
  environment?: string;
  release?: string;
  enableNative?: boolean;
  tracesSampleRate?: number;
}

export const initTelemetry = (config: TelemetryConfig): void => {
  if (!config.dsn) {
    return;
  }

  Sentry.init({
    dsn: config.dsn,
    environment: config.environment ?? "development",
    release: config.release,
    enableNative: config.enableNative ?? true,
    tracesSampleRate: config.tracesSampleRate ?? 0.2,
  });
};

export const captureError = (error: unknown, context?: Record<string, unknown>): void => {
  Sentry.captureException(error, (scope: Scope) => {
    if (context) {
      Object.entries(context).forEach(([key, value]) => {
        scope.setContext(key, { value });
      });
    }
    scope.setTag("source", "mobile");
    return scope;
  });
};

export const captureMessage = (message: string, level: Sentry.SeverityLevel = "info"): void => {
  Sentry.captureMessage(message, level);
};

export const withPerformance = async <T>(name: string, fn: () => Promise<T>): Promise<T> => {
  const transaction = Sentry.startTransaction({ name });
  try {
    const result = await fn();
    transaction.finish();
    return result;
  } catch (error) {
    transaction.setStatus("internal_error");
    transaction.finish();
    throw error;
  }
};
