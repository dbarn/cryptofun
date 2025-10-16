import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { LineChart } from '../components/LineChart';
import { usePortfolioStore } from '../store/portfolioStore';
import { ChartRange } from '../types';
import { formatCurrency } from '../utils/format';

const RANGES: ChartRange[] = ['1D', '1W', '1M', '3M', '1Y'];

export function HistoricalChartScreen() {
  const historical = usePortfolioStore((state) => state.historical);
  const selectedRange = usePortfolioStore((state) => state.selectedRange);
  const loadHistorical = usePortfolioStore((state) => state.loadHistorical);
  const historicalLoading = usePortfolioStore((state) => state.historicalLoading);

  const data = historical[selectedRange] ?? [];

  const handleSelectRange = useCallback(
    (range: ChartRange) => {
      loadHistorical(range).catch(() => undefined);
    },
    [loadHistorical],
  );

  useFocusEffect(
    useCallback(() => {
      if (!data.length) {
        loadHistorical(selectedRange).catch(() => undefined);
      }
    }, [data.length, loadHistorical, selectedRange]),
  );

  const latestValue = data.at(-1)?.value;

  return (
    <ScrollView contentContainerStyle={styles.container} testID="historical-screen">
      <View style={styles.header}>
        <Text style={styles.heading}>Historical portfolio performance</Text>
        <Text style={styles.subheading}>
          Visualise how your account value has evolved and compare across timeframes.
        </Text>
      </View>

      <View style={styles.rangeSelector} accessibilityRole="tablist">
        {RANGES.map((range) => {
          const isActive = range === selectedRange;
          return (
            <Pressable
              key={range}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={`Show ${range} performance`}
              style={({ pressed }) => [
                styles.rangeButton,
                isActive && styles.rangeButtonActive,
                pressed && styles.rangeButtonPressed,
              ]}
              onPress={() => handleSelectRange(range)}
            >
              <Text style={[styles.rangeLabel, isActive && styles.rangeLabelActive]}>{range}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.chartWrapper}>
        {historicalLoading && !data.length ? (
          <ActivityIndicator style={{ marginVertical: 24 }} />
        ) : (
          <LineChart data={data} />
        )}
      </View>

      {latestValue ? (
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Latest valuation</Text>
          <Text style={styles.summaryValue}>{formatCurrency(latestValue)}</Text>
          <Text style={styles.summaryHint}>
            Updated {data.at(-1)?.timestamp ? new Date(data.at(-1)!.timestamp).toLocaleString() : ''}
          </Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    paddingBottom: 40,
    gap: 20,
    backgroundColor: '#f8fafc',
  },
  header: {
    gap: 8,
  },
  heading: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a',
  },
  subheading: {
    fontSize: 15,
    color: '#475569',
    lineHeight: 20,
  },
  rangeSelector: {
    flexDirection: 'row',
    gap: 12,
  },
  rangeButton: {
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 18,
    backgroundColor: '#e2e8f0',
  },
  rangeButtonActive: {
    backgroundColor: '#1d4ed8',
  },
  rangeButtonPressed: {
    opacity: 0.85,
  },
  rangeLabel: {
    color: '#334155',
    fontWeight: '600',
  },
  rangeLabelActive: {
    color: '#fff',
  },
  chartWrapper: {
    backgroundColor: 'transparent',
  },
  summaryCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 20,
    gap: 8,
    shadowColor: '#0f172a',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  summaryTitle: {
    fontSize: 16,
    color: '#475569',
  },
  summaryValue: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0f172a',
  },
  summaryHint: {
    color: '#64748b',
    fontSize: 13,
  },
});
