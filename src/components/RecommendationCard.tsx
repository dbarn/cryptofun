import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Recommendation } from '../types';
import { formatPercentage } from '../utils/format';

type RecommendationCardProps = {
  recommendation: Recommendation;
  onPress?: (recommendation: Recommendation) => void;
};

function RecommendationCardComponent({ recommendation, onPress }: RecommendationCardProps) {
  const handlePress = () => {
    onPress?.(recommendation);
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [styles.container, pressed && styles.containerPressed]}
      accessibilityRole="button"
      accessibilityHint="Shows more details about this recommendation"
      accessibilityLabel={`${recommendation.title}. Expected return ${formatPercentage(
        recommendation.expectedReturn,
      )}`}
      testID={`recommendation-${recommendation.id}`}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.symbol}>{recommendation.symbol}</Text>
          <Text style={styles.title}>{recommendation.title}</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{recommendation.riskLevel} risk</Text>
        </View>
      </View>
      <Text style={styles.summary}>{recommendation.summary}</Text>
      <View style={styles.metaRow}>
        <Text style={styles.metaText}>Expected return {formatPercentage(recommendation.expectedReturn)}</Text>
        <Text style={styles.metaText}>{recommendation.timeframe}</Text>
      </View>
      <View style={styles.tagsRow}>
        {recommendation.tags.map((tag) => (
          <View key={tag} style={styles.tag} accessibilityRole="text">
            <Text style={styles.tagText}>{tag}</Text>
          </View>
        ))}
      </View>
    </Pressable>
  );
}

export const RecommendationCard = memo(RecommendationCardComponent);

const styles = StyleSheet.create({
  container: {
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
  containerPressed: {
    transform: [{ scale: 0.997 }],
    opacity: 0.9,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  symbol: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0f172a',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
    marginTop: 4,
  },
  badge: {
    backgroundColor: '#dbeafe',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  badgeText: {
    color: '#1d4ed8',
    fontWeight: '600',
    fontSize: 12,
  },
  summary: {
    fontSize: 15,
    lineHeight: 20,
    color: '#475569',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '600',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    backgroundColor: '#1d4ed8',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '600',
  },
});
