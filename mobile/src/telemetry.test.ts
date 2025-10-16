import * as Sentry from "@sentry/react-native";

import { captureError, captureMessage, initTelemetry, withPerformance } from "./telemetry";

jest.mock("@sentry/react-native", () => {
  const scopeMock = {
    setContext: jest.fn(),
    setTag: jest.fn(),
  };
  return {
    init: jest.fn(),
    captureException: jest.fn((_: unknown, scopeCallback?: (scope: typeof scopeMock) => typeof scopeMock) => {
      if (scopeCallback) {
        scopeCallback(scopeMock);
      }
    }),
    captureMessage: jest.fn(),
    startTransaction: jest.fn(() => ({ finish: jest.fn(), setStatus: jest.fn() })),
    SeverityLevel: {
      Fatal: "fatal",
      Error: "error",
      Warning: "warning",
      Log: "log",
      Info: "info",
      Debug: "debug",
    },
  };
});

describe("telemetry", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("initialises Sentry when DSN is provided", () => {
    initTelemetry({ dsn: "https://example.com/123", environment: "test", release: "1.0.0" });
    expect(Sentry.init).toHaveBeenCalledWith(
      expect.objectContaining({
        dsn: "https://example.com/123",
        environment: "test",
        release: "1.0.0",
      }),
    );
  });

  it("skips Sentry initialisation when DSN is empty", () => {
    initTelemetry({});
    expect(Sentry.init).not.toHaveBeenCalled();
  });

  it("captures errors with additional context", () => {
    captureError(new Error("boom"), { feature: "profile" });
    expect(Sentry.captureException).toHaveBeenCalledTimes(1);
    const scopeCallback = (Sentry.captureException as jest.Mock).mock.calls[0][1] as (scope: {
      setContext: jest.Mock;
      setTag: jest.Mock;
    }) => unknown;
    const scope = { setContext: jest.fn(), setTag: jest.fn() };
    scopeCallback(scope);
    expect(scope.setContext).toHaveBeenCalledWith("feature", { value: "profile" });
    expect(scope.setTag).toHaveBeenCalledWith("source", "mobile");
  });

  it("captures messages with the provided level", () => {
    captureMessage("Something happened", "warning");
    expect(Sentry.captureMessage).toHaveBeenCalledWith("Something happened", "warning");
  });

  it("wraps async work with performance spans", async () => {
    const result = await withPerformance("load", async () => "done");
    expect(result).toBe("done");
    expect(Sentry.startTransaction).toHaveBeenCalledWith({ name: "load" });
  });
});
