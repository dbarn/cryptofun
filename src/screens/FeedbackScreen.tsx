import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { submitFeedback } from '../api/client';
import { RootStackParamList } from '../navigation/types';
import { useAuthStore } from '../store/authStore';
import { FeedbackPayload } from '../types';

const SENTIMENT_OPTIONS: FeedbackPayload['sentiment'][] = ['bullish', 'neutral', 'bearish'];

export type FeedbackScreenProps = NativeStackScreenProps<RootStackParamList, 'Feedback'>;

export function FeedbackScreen({ route }: FeedbackScreenProps) {
  const token = useAuthStore((state) => state.token);
  const [message, setMessage] = useState(route.params?.contextId ? `Regarding ${route.params.contextId}: ` : '');
  const [email, setEmail] = useState('');
  const [sentiment, setSentiment] = useState<FeedbackPayload['sentiment']>('neutral');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async () => {
    if (!message.trim()) {
      Alert.alert('Share more context', 'Please add a short message so we can review your feedback.');
      return;
    }

    setSubmitting(true);
    setSuccess(false);

    try {
      await submitFeedback(
        {
          message: message.trim(),
          sentiment,
          email: email.trim() || undefined,
        },
        token,
      );
      setMessage(route.params?.contextId ? `Regarding ${route.params.contextId}: ` : '');
      setEmail('');
      setSentiment('neutral');
      setSuccess(true);
    } catch (error) {
      Alert.alert('Unable to send feedback', 'Please try again once you are back online.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.select({ ios: 'padding', android: undefined })}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        testID="feedback-screen"
      >
        <View style={styles.header}>
          <Text style={styles.heading}>We value your feedback</Text>
          <Text style={styles.subtitle}>
            Tell us what you think about today&apos;s recommendations and how we can improve your experience.
          </Text>
        </View>

        <View style={styles.segmentedControl} accessibilityRole="radiogroup">
          {SENTIMENT_OPTIONS.map((option) => {
            const isActive = option === sentiment;
            return (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityState={{ checked: isActive }}
                accessibilityLabel={`Feedback sentiment ${option}`}
                style={({ pressed }) => [
                  styles.segment,
                  isActive && styles.segmentActive,
                  pressed && styles.segmentPressed,
                ]}
                onPress={() => setSentiment(option)}
                testID={`feedback-sentiment-${option}`}
              >
                <Text style={[styles.segmentLabel, isActive && styles.segmentLabelActive]}>
                  {option.toUpperCase()}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.label}>Message</Text>
        <TextInput
          value={message}
          onChangeText={setMessage}
          style={styles.messageInput}
          placeholder="Share your thoughts"
          multiline
          numberOfLines={4}
          accessibilityLabel="Feedback message"
          testID="feedback-message-input"
          textAlignVertical="top"
        />

        <Text style={styles.label}>Contact email (optional)</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          style={styles.input}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          accessibilityLabel="Contact email"
          testID="feedback-email-input"
        />

        <Pressable
          onPress={handleSubmit}
          disabled={submitting}
          style={({ pressed }) => [
            styles.submitButton,
            (pressed || submitting) && styles.submitButtonPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Send feedback"
          testID="feedback-submit-button"
        >
          {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitLabel}>Send</Text>}
        </Pressable>

        {success ? (
          <Text style={styles.successMessage} accessibilityLiveRegion="polite" testID="feedback-success">
            Thanks! Your feedback helps us tailor smarter recommendations.
          </Text>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    padding: 24,
    paddingBottom: 40,
    gap: 16,
  },
  header: {
    gap: 8,
  },
  heading: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a',
  },
  subtitle: {
    fontSize: 15,
    color: '#475569',
    lineHeight: 20,
  },
  segmentedControl: {
    flexDirection: 'row',
    gap: 12,
  },
  segment: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#e2e8f0',
  },
  segmentActive: {
    backgroundColor: '#2563eb',
  },
  segmentPressed: {
    opacity: 0.85,
  },
  segmentLabel: {
    fontWeight: '600',
    color: '#1e293b',
  },
  segmentLabelActive: {
    color: '#fff',
  },
  label: {
    fontSize: 14,
    color: '#475569',
    fontWeight: '600',
  },
  messageInput: {
    minHeight: 120,
    borderRadius: 16,
    padding: 16,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#cbd5f5',
    fontSize: 15,
    lineHeight: 20,
  },
  input: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#cbd5f5',
    fontSize: 15,
  },
  submitButton: {
    marginTop: 12,
    backgroundColor: '#16a34a',
    paddingVertical: 16,
    borderRadius: 999,
    alignItems: 'center',
  },
  submitButtonPressed: {
    opacity: 0.85,
  },
  submitLabel: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  successMessage: {
    color: '#16a34a',
    fontWeight: '600',
    marginTop: 12,
  },
});
