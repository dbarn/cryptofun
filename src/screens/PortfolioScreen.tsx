import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { usePortfolioStore } from '../store/portfolioStore';
import { formatCurrency, formatDateTime, formatPercentage } from '../utils/format';

export function PortfolioScreen() {
  const portfolio = usePortfolioStore((state) => state.portfolio);
  const loading = usePortfolioStore((state) => state.loading);
  const refreshAll = usePortfolioStore((state) => state.refreshAll);
  const offline = usePortfolioStore((state) => state.offline);
  const error = usePortfolioStore((state) => state.error);

  const handleRefresh = useCallback(() => {
    refreshAll().catch(() => undefined);
  }, [refreshAll]);

  useFocusEffect(
    useCallback(() => {
      if (!portfolio) {
        refreshAll().catch(() => undefined);
      }
    }, [portfolio, refreshAll]),
  );

  return (
    <ScrollView
      testID="portfolio-screen"
      contentContainerStyle={styles.container}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={handleRefresh} />}
    >
      {portfolio ? (
        <View style={styles.section} accessible accessibilityRole="summary">
          <Text style={styles.sectionLabel}>Total portfolio value</Text>
          <Text style={styles.totalValue}>{formatCurrency(portfolio.totalValue)}</Text>
          <Text
            style={[
              styles.changeValue,
              portfolio.changePercentage >= 0 ? styles.positive : styles.negative,
            ]}
            accessibilityLabel={`Change ${formatPercentage(portfolio.changePercentage)}`}
          >
            {formatPercentage(portfolio.changePercentage)} today
          </Text>
          <Text style={styles.updatedAt}>Updated {formatDateTime(portfolio.updatedAt)}</Text>
        </View>
      ) : null}

      {offline ? (
        <View style={[styles.section, styles.banner]} accessibilityLiveRegion="polite">
          <Text style={styles.bannerText}>Offline mode: showing the most recent cached data.</Text>
        </View>
      ) : null}

      {error ? (
        <View style={[styles.section, styles.errorBanner]} accessibilityLiveRegion="assertive">
          <Text style={styles.errorTitle}>We couldn&apos;t refresh your data.</Text>
          <Text style={styles.errorSubtitle}>{error}</Text>
        </View>
      ) : null}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Holdings</Text>
        {portfolio?.assets.map((asset) => (
          <View
            key={asset.id}
            style={styles.assetRow}
            accessible
            accessibilityRole="summary"
            accessibilityLabel={`${asset.name} allocation ${asset.allocation}% value ${formatCurrency(
              asset.value,
            )}`}
          >
            <View style={styles.assetMeta}>
              <Text style={styles.assetSymbol}>{asset.symbol}</Text>
              <Text style={styles.assetName}>{asset.name}</Text>
            </View>
            <View style={styles.assetMetrics}>
              <Text style={styles.assetValue}>{formatCurrency(asset.value)}</Text>
              <Text
                style={[
                  styles.assetChange,
                  asset.changePercentage >= 0 ? styles.positive : styles.negative,
                ]}
              >
                {formatPercentage(asset.changePercentage)}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    paddingBottom: 40,
    gap: 16,
    backgroundColor: '#f8fafc',
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 20,
    shadowColor: '#0f172a',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  sectionLabel: {
    fontSize: 16,
    color: '#475569',
  },
  totalValue: {
    fontSize: 32,
    color: '#0f172a',
    fontWeight: '700',
    marginTop: 6,
  },
  changeValue: {
    fontSize: 16,
    marginTop: 8,
    fontWeight: '600',
  },
  positive: {
    color: '#16a34a',
  },
  negative: {
    color: '#dc2626',
  },
  updatedAt: {
    color: '#6b7280',
    marginTop: 8,
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 12,
  },
  assetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2e8f0',
  },
  assetMeta: {
    flexShrink: 1,
  },
  assetSymbol: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  assetName: {
    fontSize: 13,
    color: '#64748b',
  },
  assetMetrics: {
    alignItems: 'flex-end',
  },
  assetValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0f172a',
  },
  assetChange: {
    fontSize: 13,
    marginTop: 4,
  },
  banner: {
    backgroundColor: '#dbeafe',
  },
  bannerText: {
    color: '#1d4ed8',
    fontWeight: '500',
    textAlign: 'center',
  },
  errorBanner: {
    backgroundColor: '#fee2e2',
  },
  errorTitle: {
    color: '#b91c1c',
    fontWeight: '700',
    marginBottom: 6,
  },
  errorSubtitle: {
    color: '#7f1d1d',
  },
});
