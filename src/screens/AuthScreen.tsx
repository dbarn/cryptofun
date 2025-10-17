import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useAuthStore } from '../store/authStore';
import { RootStackParamList } from '../navigation/types';

export type AuthScreenProps = NativeStackScreenProps<RootStackParamList, 'Auth'>;

export function AuthScreen(_: AuthScreenProps) {
  const [email, setEmail] = useState('investor@example.com');
  const [password, setPassword] = useState('password123');

  const login = useAuthStore((state) => state.login);
  const status = useAuthStore((state) => state.status);
  const error = useAuthStore((state) => state.error);

  const isLoading = status === 'loading';

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      return;
    }

    try {
      await login({ email: email.trim(), password: password.trim() });
    } catch (loginError) {
      console.warn('Login failed', loginError);
    }
  };

  return (
    <SafeAreaView style={styles.container} testID="auth-screen">
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.select({ ios: 'padding', android: undefined })}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View accessibilityRole="header" style={styles.headerContainer}>
            <Text style={styles.heading}>Welcome back</Text>
            <Text style={styles.subheading}>
              Sign in to review your portfolio, explore daily recommendations, and stay on top of the market.
            </Text>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="you@example.com"
              value={email}
              onChangeText={setEmail}
              style={styles.input}
              textContentType="username"
              accessible
              accessibilityLabel="Email address"
              testID="auth-email-input"
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              secureTextEntry
              placeholder="Enter your password"
              value={password}
              onChangeText={setPassword}
              style={styles.input}
              textContentType="password"
              accessible
              accessibilityLabel="Password"
              testID="auth-password-input"
            />
          </View>

          {error ? (
            <Text accessibilityLiveRegion="polite" style={styles.errorText}>
              {error}
            </Text>
          ) : null}

          <View style={styles.submitContainer}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sign in"
              accessibilityHint="Authenticates your session"
              style={({ pressed }) => [
                styles.button,
                pressed && styles.buttonActive,
                isLoading && styles.buttonDisabled,
              ]}
              disabled={isLoading}
              testID="auth-submit-button"
              onPress={handleLogin}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Sign in</Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  content: {
    flexGrow: 1,
    padding: 24,
    justifyContent: 'center',
  },
  headerContainer: {
    marginBottom: 32,
  },
  heading: {
    fontSize: 28,
    fontWeight: '700',
    color: '#f8fafc',
    marginBottom: 12,
  },
  subheading: {
    fontSize: 16,
    lineHeight: 22,
    color: '#cbd5f5',
  },
  formGroup: {
    marginBottom: 24,
  },
  label: {
    color: '#cbd5f5',
    fontSize: 14,
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#1f2937',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: '#f8fafc',
    fontSize: 16,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.4)',
  },
  errorText: {
    color: '#f87171',
    marginBottom: 16,
  },
  submitContainer: {
    marginTop: 12,
  },
  button: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonActive: {
    opacity: 0.85,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
});
