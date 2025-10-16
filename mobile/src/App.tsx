import React, { useEffect } from "react";
import { SafeAreaView, Text } from "react-native";

import { initTelemetry } from "./telemetry";
import { logger } from "./logger";

interface AppProps {
  sentryDsn?: string;
  environment?: string;
  release?: string;
}

export const App: React.FC<AppProps> = ({ sentryDsn, environment, release }) => {
  useEffect(() => {
    initTelemetry({
      dsn: sentryDsn,
      environment,
      release,
    });
    logger.info("app.boot", { environment: environment ?? "development" });
  }, [environment, release, sentryDsn]);

  return (
    <SafeAreaView>
      <Text accessibilityLabel="welcome-message">Welcome to the mobile app starter</Text>
    </SafeAreaView>
  );
};

export default App;
