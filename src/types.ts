export type Asset = {
  id: string;
  name: string;
};

export type PriceCandle = {
  date: string; // ISO date (yyyy-mm-dd)
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export type FeatureVector = {
  priceChange1d: number;
  priceChange7d: number;
  sma5: number;
  sma10: number;
  ema5: number;
  ema10: number;
  rsi14: number;
  volatility14: number;
  latestClose: number;
  momentumOscillator: number;
};

export type AgentRecommendation = {
  signal: 'buy' | 'sell' | 'hold';
  confidence: number; // 0 - 1
  rationale: string;
};

export type RecommendationRecord = {
  id?: number;
  assetId: string;
  generatedAt: string;
  signal: 'buy' | 'sell' | 'hold';
  confidence: number;
  rationale: string;
  features: FeatureVector;
  riskLevel: 'low' | 'medium' | 'high';
  expectedReturn: number;
  metadata: {
    performanceWindowDays: number;
    trailingVolatility: number;
  };
};

export type StoredRecommendation = RecommendationRecord & {
  id: number;
};
