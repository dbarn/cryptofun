import { useMemo } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Polyline, Stop } from 'react-native-svg';

import { ChartPoint } from '../types';
import { formatCurrency } from '../utils/format';

type LineChartProps = {
  data: ChartPoint[];
  height?: number;
  stroke?: string;
};

const PADDING = 16;

export function LineChart({ data, height = 220, stroke = '#2563eb' }: LineChartProps) {
  const { width: deviceWidth } = useWindowDimensions();
  const width = Math.min(deviceWidth - PADDING * 2, 480);

  const { path, polyline, min, max } = useMemo(() => buildPaths(data, width, height), [
    data,
    height,
    width,
  ]);

  if (data.length < 2) {
    return (
      <View style={styles.emptyState}>
        <Text style={styles.emptyText}>Not enough data to render chart.</Text>
      </View>
    );
  }

  return (
    <View
      style={[styles.container, { height, width: '100%' }]}
      accessibilityRole="image"
      accessibilityLabel="Portfolio value over time"
    >
      <Svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <LinearGradient id="lineGradient" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={stroke} stopOpacity="0.4" />
            <Stop offset="1" stopColor={stroke} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Path d={path} fill="url(#lineGradient)" opacity={0.35} />
        <Polyline
          points={polyline}
          stroke={stroke}
          strokeWidth={3}
          fill="none"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </Svg>
      <View style={styles.labelsRow}>
        <Text style={styles.label}>{formatCurrency(min)}</Text>
        <Text style={styles.label}>{formatCurrency(max)}</Text>
      </View>
    </View>
  );
}

function buildPaths(data: ChartPoint[], width: number, height: number) {
  if (!data.length) {
    return { path: '', polyline: '', min: 0, max: 0 };
  }

  const values = data.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const valueRange = max - min || 1;

  const usableWidth = width - PADDING * 2;
  const usableHeight = height - PADDING * 2;

  const polylinePoints = data
    .map((point, index) => {
      const x = PADDING + (index / (data.length - 1 || 1)) * usableWidth;
      const normalised = (point.value - min) / valueRange;
      const y = height - PADDING - normalised * usableHeight;
      return `${x},${y}`;
    })
    .join(' ');

  const areaPath = `${['M', PADDING, height - PADDING].join(' ')} L ${polylinePoints.replace(/ /g, ' L ')} L ${
    PADDING + usableWidth
  } ${height - PADDING} Z`;

  return { path: areaPath, polyline: polylinePoints, min, max };
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 12,
    shadowColor: '#0f172a',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  labelsRow: {
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  label: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyText: {
    color: '#64748b',
  },
});
