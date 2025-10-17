import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import {
  fetchHistorical,
  fetchPortfolio,
  fetchRecommendationDetail,
  fetchRecommendations,
} from '../api/client';
import { ChartPoint, ChartRange, PortfolioSummary, Recommendation, RecommendationDetail } from '../types';
import { useAuthStore } from './authStore';

const PORTFOLIO_CACHE_KEY = 'cache.portfolio';
const RECOMMENDATIONS_CACHE_KEY = 'cache.recommendations';
const HISTORICAL_CACHE_KEY = 'cache.historical';

const DEFAULT_RANGE: ChartRange = '1M';

type HistoricalMap = Partial<Record<ChartRange, ChartPoint[]>>;

type PortfolioState = {
  portfolio: PortfolioSummary | null;
  recommendations: Recommendation[];
  historical: HistoricalMap;
  selectedRange: ChartRange;
  loading: boolean;
  historicalLoading: boolean;
  error?: string;
  offline: boolean;
  hydrate: () => Promise<void>;
  refreshAll: () => Promise<void>;
  loadHistorical: (range: ChartRange, force?: boolean) => Promise<void>;
  getRecommendation: (id: string) => Recommendation | undefined;
  fetchRecommendationDetail: (id: string) => Promise<RecommendationDetail | undefined>;
  setOffline: (offline: boolean) => void;
};

function parseCachedValue<T>(value: [string, string | null]): T | null {
  try {
    return value[1] ? (JSON.parse(value[1]) as { data: T }).data : null;
  } catch (error) {
    console.warn('Failed to parse cache', error);
    return null;
  }
}

async function persistCache(key: string, data: unknown) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify({ data, timestamp: Date.now() }));
  } catch (error) {
    console.warn('Failed to persist cache', error);
  }
}

export const usePortfolioStore = create<PortfolioState>((set, get) => ({
  portfolio: null,
  recommendations: [],
  historical: {},
  selectedRange: DEFAULT_RANGE,
  loading: false,
  historicalLoading: false,
  error: undefined,
  offline: false,
  hydrate: async () => {
    try {
      const values = await AsyncStorage.multiGet([
        PORTFOLIO_CACHE_KEY,
        RECOMMENDATIONS_CACHE_KEY,
        HISTORICAL_CACHE_KEY,
      ]);

      set({
        portfolio: parseCachedValue<PortfolioSummary>(values[0]),
        recommendations: parseCachedValue<Recommendation[]>(values[1]) ?? [],
        historical: parseCachedValue<HistoricalMap>(values[2]) ?? {},
      });
    } catch (error) {
      console.warn('Failed to hydrate cache', error);
    }
  },
  refreshAll: async () => {
    const token = useAuthStore.getState().token;
    set({ loading: true, error: undefined });

    try {
      const [portfolioResponse, recommendationsResponse] = await Promise.all([
        fetchPortfolio(token),
        fetchRecommendations(token),
      ]);

      set({ portfolio: portfolioResponse, recommendations: recommendationsResponse, loading: false });
      await AsyncStorage.multiSet([
        [PORTFOLIO_CACHE_KEY, JSON.stringify({ data: portfolioResponse, timestamp: Date.now() })],
        [RECOMMENDATIONS_CACHE_KEY, JSON.stringify({ data: recommendationsResponse, timestamp: Date.now() })],
      ]);
    } catch (error) {
      set({ loading: false, error: getMessage(error) });
    }
  },
  loadHistorical: async (range: ChartRange, force = false) => {
    const { historical } = get();
    const cached = historical[range];
    if (cached && !force) {
      set({ selectedRange: range });
      return;
    }

    const token = useAuthStore.getState().token;
    set({ historicalLoading: true, selectedRange: range, error: undefined });

    try {
      const data = await fetchHistorical(range, token);
      const updatedHistorical = { ...get().historical, [range]: data } as HistoricalMap;
      set({ historical: updatedHistorical, historicalLoading: false });
      await persistCache(HISTORICAL_CACHE_KEY, updatedHistorical);
    } catch (error) {
      set({ historicalLoading: false, error: getMessage(error) });
    }
  },
  getRecommendation: (id: string) => {
    return get().recommendations.find((item) => item.id === id);
  },
  fetchRecommendationDetail: async (id: string) => {
    try {
      const token = useAuthStore.getState().token;
      const detail = await fetchRecommendationDetail(id, token);
      set({
        recommendations: get().recommendations.map((item) => (item.id === id ? detail : item)),
      });
      return detail;
    } catch (error) {
      set({ error: getMessage(error) });
      return undefined;
    }
  },
  setOffline: (offline: boolean) => {
    set({ offline });
  },
}));

function getMessage(error: unknown): string {
  if (typeof error === 'string') {
    return error;
  }
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message: unknown }).message);
  }
  return 'Unable to complete the operation';
}
