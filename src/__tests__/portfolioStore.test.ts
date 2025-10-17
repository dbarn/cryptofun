import { act } from '@testing-library/react-native';

import * as api from '../api/client';
import { usePortfolioStore } from '../store/portfolioStore';

jest.mock('../api/client', () => ({
  fetchPortfolio: jest.fn(),
  fetchRecommendations: jest.fn(),
  fetchHistorical: jest.fn(),
  fetchRecommendationDetail: jest.fn(),
}));

const fetchPortfolioMock = api.fetchPortfolio as jest.MockedFunction<typeof api.fetchPortfolio>;
const fetchRecommendationsMock =
  api.fetchRecommendations as jest.MockedFunction<typeof api.fetchRecommendations>;
const fetchHistoricalMock = api.fetchHistorical as jest.MockedFunction<typeof api.fetchHistorical>;

describe('portfolioStore', () => {
  beforeEach(() => {
    usePortfolioStore.setState({
      portfolio: null,
      recommendations: [],
      historical: {},
      selectedRange: '1M',
      loading: false,
      historicalLoading: false,
      error: undefined,
      offline: false,
    });
    jest.clearAllMocks();
  });

  it('refreshes portfolio and recommendations', async () => {
    const mockPortfolio = {
      totalValue: 100000,
      changePercentage: 1.23,
      cashBalance: 20000,
      assets: [],
      updatedAt: new Date().toISOString(),
    };

    const mockRecommendations = [
      {
        id: '1',
        symbol: 'AAPL',
        title: 'Add Apple',
        summary: 'Strong fundamentals',
        rationale: 'Solid revenue growth',
        riskLevel: 'Medium' as const,
        expectedReturn: 8,
        timeframe: '6M',
        tags: ['tech'],
        updatedAt: new Date().toISOString(),
      },
    ];

    fetchPortfolioMock.mockResolvedValue(mockPortfolio as any);
    fetchRecommendationsMock.mockResolvedValue(mockRecommendations as any);

    await act(async () => {
      await usePortfolioStore.getState().refreshAll();
    });

    const state = usePortfolioStore.getState();
    expect(state.portfolio).toEqual(mockPortfolio);
    expect(state.recommendations).toEqual(mockRecommendations);
    expect(state.loading).toBe(false);
  });

  it('caches historical results by range', async () => {
    const series = Array.from({ length: 5 }).map((_, index) => ({
      timestamp: new Date(Date.now() - index * 3600 * 1000).toISOString(),
      value: 90000 + index * 1000,
    }));

    fetchHistoricalMock.mockResolvedValueOnce(series as any);

    await act(async () => {
      await usePortfolioStore.getState().loadHistorical('1M', true);
    });

    expect(fetchHistoricalMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      await usePortfolioStore.getState().loadHistorical('1M');
    });

    expect(fetchHistoricalMock).toHaveBeenCalledTimes(1);

    const state = usePortfolioStore.getState();
    expect(state.historical['1M']).toEqual(series);
  });
});
