import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { RecommendationCard } from '../components/RecommendationCard';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { usePortfolioStore } from '../store/portfolioStore';
import { Recommendation } from '../types';

export type RecommendationFeedScreenProps = BottomTabScreenProps<
  MainTabParamList,
  'Recommendations'
>;

export function RecommendationFeedScreen(_: RecommendationFeedScreenProps) {
  const recommendations = usePortfolioStore((state) => state.recommendations);
  const loading = usePortfolioStore((state) => state.loading);
  const refreshAll = usePortfolioStore((state) => state.refreshAll);
  const offline = usePortfolioStore((state) => state.offline);
  const error = usePortfolioStore((state) => state.error);

  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const handleRefresh = useCallback(() => {
    refreshAll().catch(() => undefined);
  }, [refreshAll]);

  const handleOpenRecommendation = useCallback(
    (recommendation: Recommendation) => {
      navigation.navigate('RecommendationDetail', { id: recommendation.id });
    },
    [navigation],
  );

  useFocusEffect(
    useCallback(() => {
      if (!recommendations.length) {
        refreshAll().catch(() => undefined);
      }
    }, [recommendations.length, refreshAll]),
  );

  return (
    <FlatList
      data={recommendations}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <RecommendationCard recommendation={item} onPress={handleOpenRecommendation} />
      )}
      contentContainerStyle={styles.listContent}
      ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={handleRefresh} />}
      ListEmptyComponent={() => (
        <View style={styles.emptyState} accessibilityRole="summary">
          <Text style={styles.emptyTitle}>No recommendations yet</Text>
          <Text style={styles.emptySubtitle}>
            Pull to refresh to load the latest recommendations tailored to your portfolio.
          </Text>
        </View>
      )}
      ListHeaderComponent={() => (
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>Daily recommendation feed</Text>
          <Text style={styles.bannerSubtitle}>
            Curated insights refreshed each morning at 9am Eastern time.
          </Text>
          {offline ? (
            <Text style={styles.offlineNotice} accessibilityLiveRegion="polite">
              Offline mode: viewing cached recommendations.
            </Text>
          ) : null}
          {error ? (
            <View style={styles.errorBanner} accessibilityLiveRegion="assertive">
              <Text style={styles.errorTitle}>We couldn&apos;t load new ideas.</Text>
              <Text style={styles.errorSubtitle}>{error}</Text>
            </View>
          ) : null}
        </View>
      )}
      style={styles.list}
      testID="recommendation-feed"
    />
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  listContent: {
    padding: 24,
    paddingBottom: 32,
  },
  banner: {
    marginBottom: 20,
    gap: 8,
  },
  bannerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a',
  },
  bannerSubtitle: {
    fontSize: 15,
    color: '#475569',
  },
  offlineNotice: {
    marginTop: 4,
    color: '#1d4ed8',
    fontWeight: '600',
  },
  errorBanner: {
    marginTop: 16,
    backgroundColor: '#fee2e2',
    borderRadius: 14,
    padding: 14,
  },
  errorTitle: {
    color: '#b91c1c',
    fontWeight: '700',
    marginBottom: 4,
  },
  errorSubtitle: {
    color: '#7f1d1d',
    fontSize: 13,
  },
  emptyState: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#475569',
    textAlign: 'center',
    paddingHorizontal: 24,
    lineHeight: 20,
  },
});
