export type AuthCredentials = {
  email: string;
  password: string;
};

export type UserProfile = {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
};

export type PortfolioAsset = {
  id: string;
  symbol: string;
  name: string;
  allocation: number;
  value: number;
  changePercentage: number;
};

export type PortfolioSummary = {
  totalValue: number;
  changePercentage: number;
  cashBalance: number;
  assets: PortfolioAsset[];
  updatedAt: string;
};

export type RecommendationRiskLevel = 'Low' | 'Medium' | 'High';

export type Recommendation = {
  id: string;
  symbol: string;
  title: string;
  summary: string;
  rationale: string;
  riskLevel: RecommendationRiskLevel;
  expectedReturn: number;
  timeframe: string;
  tags: string[];
  updatedAt: string;
};

export type RecommendationDetail = Recommendation & {
  keyMetrics: Array<{ label: string; value: string }>;
};

export type ChartPoint = {
  timestamp: string;
  value: number;
};

export type ChartRange = '1D' | '1W' | '1M' | '3M' | '1Y';

export type FeedbackPayload = {
  message: string;
  sentiment: 'bullish' | 'neutral' | 'bearish';
  email?: string;
};

export type FeedbackResponse = {
  success: boolean;
  id: string;
  receivedAt: string;
};
