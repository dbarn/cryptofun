import Constants from 'expo-constants';
import { Platform } from 'react-native';

import {
  AuthCredentials,
  ChartPoint,
  ChartRange,
  FeedbackPayload,
  FeedbackResponse,
  PortfolioAsset,
  PortfolioSummary,
  Recommendation,
  RecommendationDetail,
  UserProfile,
} from '../types';

const DEFAULT_BASE_URL = 'https://example.com/api';
const API_BASE_URL =
  (Constants?.expoConfig?.extra as { apiBaseUrl?: string } | undefined)?.apiBaseUrl ??
  process.env.EXPO_PUBLIC_API_BASE_URL ??
  DEFAULT_BASE_URL;

const USE_MOCK_DATA =
  API_BASE_URL === DEFAULT_BASE_URL || API_BASE_URL.includes('example.com') || process.env.EXPO_PUBLIC_USE_MOCK_DATA === 'true';

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status = 500, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: Record<string, unknown> | undefined;
  token?: string | null;
  headers?: Record<string, string>;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (USE_MOCK_DATA) {
    return mockRequest<T>(path, options);
  }

  const { method = 'GET', body, token, headers } = options;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    const errorBody = await safeReadJson(response);
    throw new ApiError(
      (errorBody as { message?: string })?.message ?? response.statusText,
      response.status,
      errorBody,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

async function safeReadJson(response: Response) {
  try {
    return await response.clone().json();
  } catch (error) {
    return await response.text();
  }
}

function mockRequest<T>(path: string, options: RequestOptions): T {
  const { body } = options;

  if (path.startsWith('/auth/login')) {
    const credentials = body as AuthCredentials | undefined;
    if (!credentials?.email || !credentials?.password) {
      throw new ApiError('Missing credentials', 400);
    }

    const profile = mockUserProfile(credentials.email);
    return {
      token: `mock-token-${profile.id}`,
      user: profile,
    } as unknown as T;
  }

  if (path.startsWith('/auth/refresh')) {
    return {
      token: `refreshed-token-${Date.now()}`,
    } as unknown as T;
  }

  if (path.startsWith('/portfolio')) {
    return mockPortfolioSummary() as unknown as T;
  }

  if (path.startsWith('/recommendations/') && path.split('/').length === 3) {
    const identifier = path.split('/')[2];
    return mockRecommendationDetail(identifier) as unknown as T;
  }

  if (path.startsWith('/recommendations')) {
    return mockRecommendations() as unknown as T;
  }

  if (path.startsWith('/historical')) {
    const url = new URL(`${API_BASE_URL}${path}`);
    const range = (url.searchParams.get('range') ?? '1M') as ChartRange;
    return mockHistorical(range) as unknown as T;
  }

  if (path.startsWith('/feedback')) {
    return {
      success: true,
      id: `feedback-${Date.now()}`,
      receivedAt: new Date().toISOString(),
    } as unknown as T;
  }

  if (path.startsWith('/push/register')) {
    return {
      success: true,
    } as unknown as T;
  }

  throw new ApiError(`No mock available for ${path}`, 404);
}

export async function login(credentials: AuthCredentials) {
  return request<{ token: string; user: UserProfile }>('/auth/login', {
    method: 'POST',
    body: credentials,
  });
}

export async function refreshSession(token: string) {
  return request<{ token: string }>('/auth/refresh', {
    method: 'POST',
    token,
  });
}

export async function fetchPortfolio(token?: string | null) {
  const summary = await request<PortfolioSummary>('/portfolio', { token });
  return summary;
}

export async function fetchRecommendations(token?: string | null) {
  return request<Recommendation[]>('/recommendations', { token });
}

export async function fetchRecommendationDetail(id: string, token?: string | null) {
  return request<RecommendationDetail>(`/recommendations/${id}`, { token });
}

export async function fetchHistorical(range: ChartRange, token?: string | null) {
  const searchParams = new URLSearchParams({ range });
  return request<ChartPoint[]>(`/historical?${searchParams.toString()}`, { token });
}

export async function submitFeedback(payload: FeedbackPayload, token?: string | null) {
  return request<FeedbackResponse>('/feedback', {
    method: 'POST',
    body: payload,
    token,
  });
}

export async function registerPushToken(
  pushToken: string,
  platform: typeof Platform.OS,
  authToken?: string | null,
) {
  return request<{ success: boolean }>('/push/register', {
    method: 'POST',
    body: {
      pushToken,
      platform,
    },
    token: authToken,
  });
}

function mockUserProfile(email: string): UserProfile {
  const name = email.split('@')[0] ?? 'Investor';
  return {
    id: Math.random().toString(36).slice(2, 10),
    name: name.charAt(0).toUpperCase() + name.slice(1),
    email,
    avatarUrl: undefined,
  } satisfies UserProfile;
}

function mockPortfolioSummary(): PortfolioSummary {
  const assets: PortfolioAsset[] = [
    {
      id: '1',
      symbol: 'AAPL',
      name: 'Apple Inc.',
      allocation: 28,
      value: 32000,
      changePercentage: 1.2,
    },
    {
      id: '2',
      symbol: 'MSFT',
      name: 'Microsoft Corp.',
      allocation: 22,
      value: 25000,
      changePercentage: 0.8,
    },
    {
      id: '3',
      symbol: 'NVDA',
      name: 'NVIDIA Corp.',
      allocation: 18,
      value: 20000,
      changePercentage: 2.4,
    },
    {
      id: '4',
      symbol: 'SPY',
      name: 'SPDR S&P 500 ETF',
      allocation: 20,
      value: 18000,
      changePercentage: -0.4,
    },
    {
      id: '5',
      symbol: 'CASH',
      name: 'Cash Balance',
      allocation: 12,
      value: 9000,
      changePercentage: 0,
    },
  ];

  const cashBalance = assets.find((asset) => asset.symbol === 'CASH')?.value ?? 0;
  const investedValue = assets.filter((asset) => asset.symbol !== 'CASH').reduce((acc, asset) => acc + asset.value, 0);
  const totalValue = cashBalance + investedValue;
  const weightedChange = assets
    .filter((asset) => asset.symbol !== 'CASH')
    .reduce((acc, asset) => acc + asset.changePercentage * (asset.value / investedValue), 0);

  return {
    totalValue,
    changePercentage: Number(weightedChange.toFixed(2)),
    cashBalance,
    assets,
    updatedAt: new Date().toISOString(),
  } satisfies PortfolioSummary;
}

function mockRecommendations(): Recommendation[] {
  return [
    {
      id: 'rec-1',
      symbol: 'TSLA',
      title: 'Increase exposure to Tesla',
      summary: 'Strong momentum with improving margins and energy storage tailwinds.',
      rationale:
        'Tesla continues to expand its manufacturing capacity while driving down unit costs. Demand for the Model Y and energy storage remains elevated, supporting revenue growth.',
      riskLevel: 'High',
      expectedReturn: 12,
      timeframe: '6 months',
      tags: ['EV', 'Growth'],
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'rec-2',
      symbol: 'VTI',
      title: 'Add broad market exposure',
      summary: 'Rebalance portfolio with a low-cost index ETF for diversification.',
      rationale:
        'Adding exposure to the total market index reduces concentration risk while capturing long-term growth across sectors. Dollar-cost averaging smooths volatility.',
      riskLevel: 'Low',
      expectedReturn: 6,
      timeframe: '12 months',
      tags: ['ETF', 'Core'],
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'rec-3',
      symbol: 'GOOGL',
      title: 'Initiate position in Alphabet',
      summary: 'Cloud profitability inflection and resilient advertising engine.',
      rationale:
        'Alphabet is executing on AI-driven monetisation while improving operating efficiency. Continued share repurchases and cloud margin expansion support upside.',
      riskLevel: 'Medium',
      expectedReturn: 9,
      timeframe: '9 months',
      tags: ['AI', 'Quality'],
      updatedAt: new Date().toISOString(),
    },
  ];
}

function mockRecommendationDetail(id: string): RecommendationDetail {
  const base = mockRecommendations().find((item) => item.id === id) ?? mockRecommendations()[0];
  return {
    ...base,
    keyMetrics: [
      { label: '52W Range', value: '640 - 980' },
      { label: 'Revenue YoY', value: '+18%' },
      { label: 'Net Margin', value: '11%' },
    ],
    rationale:
      base.rationale +
      ' Key catalysts include product expansion, disciplined capital allocation, and secular demand trends that support sustained earnings growth.',
  } satisfies RecommendationDetail;
}

function mockHistorical(range: ChartRange): ChartPoint[] {
  const now = Date.now();
  const resolutionByRange: Record<ChartRange, number> = {
    '1D': 24,
    '1W': 14,
    '1M': 30,
    '3M': 36,
    '1Y': 52,
  };

  const points = resolutionByRange[range];
  const intervalMs =
    {
      '1D': 60 * 60 * 1000,
      '1W': 12 * 60 * 60 * 1000,
      '1M': 24 * 60 * 60 * 1000,
      '3M': 7 * 24 * 60 * 60 * 1000,
      '1Y': 7 * 24 * 60 * 60 * 1000,
    }[range] ?? 24 * 60 * 60 * 1000;

  let value = 100000;
  return Array.from({ length: points }).map((_, index) => {
    const drift = Math.sin(index / 3) * 500;
    const noise = (Math.random() - 0.5) * 600;
    value = Math.max(85000, value + drift + noise);
    return {
      timestamp: new Date(now - (points - 1 - index) * intervalMs).toISOString(),
      value: Number(value.toFixed(2)),
    } satisfies ChartPoint;
  });
}
