import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { createLogger, env } from '@project/shared';

const logger = createLogger('MobileApp');

export default function App(): JSX.Element {
  useEffect(() => {
    logger.info('Mobile application mounted', { environment: env.NODE_ENV });
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome to the Project Mobile workspace!</Text>
      <Text style={styles.subtitle}>Current mode: {env.NODE_ENV}</Text>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center'
  },
  subtitle: {
    fontSize: 16,
    color: '#555',
    textAlign: 'center'
  }
});
