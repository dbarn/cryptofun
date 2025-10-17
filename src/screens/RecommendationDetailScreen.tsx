import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { usePortfolioStore } from '../store/portfolioStore';
import { Recommendation, RecommendationDetail } from '../types';
import { formatDateTime, formatPercentage } from '../utils/format';
import { RootStackParamList } from '../navigation/types';

export type RecommendationDetailScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'RecommendationDetail'
>;

export function RecommendationDetailScreen({ route, navigation }: RecommendationDetailScreenProps) {
  const { id } = route.params;
  const getRecommendation = usePortfolioStore((state) => state.getRecommendation);
  const fetchDetail = usePortfolioStore((state) => state.fetchRecommendationDetail);
  const [detail, setDetail] = useState<Recommendation | RecommendationDetail | null>(
    () => getRecommendation(id) ?? null,
  );
  const [loading, setLoading] = useState(!detail);

  useEffect(() => {
    let mounted = true;

    const ensureDetail = async () => {
      if (!detail || !('keyMetrics' in detail)) {
        setLoading(true);
        const response = await fetchDetail(id);
        if (mounted) {
          setDetail(response ?? null);
          setLoading(false);
        }
      } else if (mounted) {
        setLoading(false);
      }
    };

    ensureDetail();

    return () => {
      mounted = false;
    };
  }, [detail, fetchDetail, id]);

  useEffect(() => {
    if (detail) {
      navigation.setOptions({ title: detail.symbol });
    }
  }, [detail, navigation]);

  const metrics = useMemo(() => {
    if (detail && 'keyMetrics' in detail) {
      return detail.keyMetrics;
    }
    return [];
  }, [detail]);

  if (loading) {
    return (
      <View style={styles.loadingContainer} testID="recommendation-detail-loading">
        <ActivityIndicator />
      </View>
    );
  }

  if (!detail) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>Recommendation not found</Text>
        <Text style={styles.errorMessage}>Please return to the feed to choose another insight.</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container} testID="recommendation-detail">
      <View style={styles.header}>
        <Text style={styles.symbol}>{detail.symbol}</Text>
        <Text style={styles.title}>{detail.title}</Text>
        <Text style={styles.subtitle}>{detail.summary}</Text>
        <View style={styles.metaRow}>
          <Text style={styles.metaText}>Updated {formatDateTime(detail.updatedAt)}</Text>
          <Text style={styles.metaText}>{detail.timeframe}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Expected return</Text>
        <Text style={[styles.cardValue, detail.expectedReturn >= 0 ? styles.positive : styles.negative]}>
          {formatPercentage(detail.expectedReturn)}
        </Text>
        <Text style={styles.cardSubtext}>Risk level: {detail.riskLevel}</Text>
      </View>

      {metrics.length ? (
        <View style={styles.card}>
          <Text style={styles.cardLabel}>Key metrics</Text>
          {metrics.map((metric) => (
            <View key={metric.label} style={styles.metricRow} accessibilityRole="summary">
              <Text style={styles.metricLabel}>{metric.label}</Text>
              <Text style={styles.metricValue}>{metric.value}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Investment thesis</Text>
        <Text style={styles.bodyText}>{detail.rationale}</Text>
      </View>

      <Pressable
        style={({ pressed }) => [styles.feedbackButton, pressed && styles.feedbackButtonPressed]}
        accessibilityRole="button"
        accessibilityLabel="Share feedback on this recommendation"
        onPress={() => navigation.navigate('Feedback', { contextId: detail.id })}
        testID="recommendation-feedback-button"
      >
        <Text style={styles.feedbackText}>Share feedback</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    paddingBottom: 32,
    backgroundColor: '#f8fafc',
    gap: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 8,
  },
  errorMessage: {
    color: '#475569',
    textAlign: 'center',
    fontSize: 16,
  },
  header: {
    gap: 10,
  },
  symbol: {
    fontSize: 16,
    color: '#1d4ed8',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a',
  },
  subtitle: {
    fontSize: 16,
    color: '#475569',
    lineHeight: 22,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metaText: {
    color: '#475569',
    fontSize: 13,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 20,
    gap: 12,
    shadowColor: '#0f172a',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  cardLabel: {
    fontSize: 15,
    color: '#475569',
    fontWeight: '600',
  },
  cardValue: {
    fontSize: 32,
    fontWeight: '700',
    color: '#0f172a',
  },
  cardSubtext: {
    color: '#475569',
    fontSize: 14,
  },
  positive: {
    color: '#16a34a',
  },
  negative: {
    color: '#dc2626',
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metricLabel: {
    color: '#475569',
    fontSize: 14,
  },
  metricValue: {
    color: '#0f172a',
    fontWeight: '600',
  },
  bodyText: {
    fontSize: 15,
    lineHeight: 22,
    color: '#475569',
  },
  feedbackButton: {
    backgroundColor: '#1d4ed8',
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center',
  },
  feedbackButtonPressed: {
    opacity: 0.85,
  },
  feedbackText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
});
