import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import NetInfo from '@react-native-community/netinfo';

import linking from './src/navigation/linking';
import { RootNavigator } from './src/navigation';
import { navigationRef } from './src/navigation/rootNavigation';
import { useAuthStore } from './src/store/authStore';
import { usePortfolioStore } from './src/store/portfolioStore';

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: '#0f172a',
    card: '#0f172a',
    text: '#f8fafc',
    border: '#1e293b',
  },
};

export default function App() {
  const initializeAuth = useAuthStore((state) => state.initialize);
  const hydrated = useAuthStore((state) => state.hydrated);
  const status = useAuthStore((state) => state.status);
  const setOffline = usePortfolioStore((state) => state.setOffline);

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setOffline(!(state.isConnected ?? true));
    });

    return () => {
      unsubscribe();
    };
  }, [setOffline]);

  if (!hydrated) {
    return <SplashScreen />;
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer linking={linking} ref={navigationRef} theme={theme}>
        <StatusBar style={status === 'authenticated' ? 'light' : 'light'} />
        <RootNavigator />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

function SplashScreen() {
  return (
    <View style={styles.splashContainer} accessible accessibilityRole="progressbar">
      <ActivityIndicator size="large" color="#2563eb" />
      <Text style={styles.splashText}>Preparing your personalised experience…</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0f172a',
    gap: 12,
    padding: 24,
  },
  splashText: {
    color: '#f8fafc',
    textAlign: 'center',
    fontSize: 16,
    lineHeight: 22,
  },
});
