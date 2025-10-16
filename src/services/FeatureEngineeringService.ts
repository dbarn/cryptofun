import { PriceHistoryRepository } from '../repositories/PriceHistoryRepository';
import { FeatureVector } from '../types';

function calculateSMA(values: number[], period: number): number {
  if (values.length < period) {
    return values[values.length - 1];
  }

  const slice = values.slice(values.length - period);
  const sum = slice.reduce((acc, curr) => acc + curr, 0);
  return sum / slice.length;
}

function calculateEMA(values: number[], period: number): number {
  if (values.length === 0) {
    return 0;
  }

  const k = 2 / (period + 1);
  let ema = values[0];

  for (let i = 1; i < values.length; i += 1) {
    ema = values[i] * k + ema * (1 - k);
  }

  return ema;
}

function calculateRSI(values: number[], period: number): number {
  let gains = 0;
  let losses = 0;
  let prev = values[0];

  for (let i = 1; i < values.length; i += 1) {
    const diff = values[i] - prev;
    if (diff >= 0) {
      gains += diff;
    } else {
      losses -= diff;
    }
    prev = values[i];
  }

  const averageGain = gains / period;
  const averageLoss = losses / period;

  if (averageLoss === 0) {
    return 100;
  }

  const rs = averageGain / averageLoss;
  return 100 - 100 / (1 + rs);
}

function calculateVolatility(values: number[], period: number): number {
  if (values.length < period + 1) {
    return 0.02;
  }

  const slice = values.slice(values.length - (period + 1));
  const returns: number[] = [];

  for (let i = 1; i < slice.length; i += 1) {
    const ret = (slice[i] - slice[i - 1]) / slice[i - 1];
    returns.push(ret);
  }

  const mean = returns.reduce((acc, curr) => acc + curr, 0) / returns.length;
  const variance =
    returns.reduce((acc, curr) => acc + (curr - mean) ** 2, 0) / returns.length;
  return Math.sqrt(variance);
}

export class FeatureEngineeringService {
  private readonly minHistory = 15;

  constructor(private readonly priceHistoryRepository: PriceHistoryRepository) {}

  buildFeatures(assetId: string): FeatureVector | null {
    const candles = this.priceHistoryRepository.getRecentCandles(
      assetId,
      60
    );

    if (candles.length < this.minHistory) {
      return null;
    }

    const closes = candles.map((candle) => candle.close);
    const latest = closes[closes.length - 1];
    const prev = closes[closes.length - 2];
    const weekIdx = Math.max(closes.length - 8, 0);

    const priceChange1d = (latest - prev) / prev;
    const priceChange7d = (latest - closes[weekIdx]) / closes[weekIdx];

    const sma5 = calculateSMA(closes, 5);
    const sma10 = calculateSMA(closes, 10);
    const ema5 = calculateEMA(closes.slice(-10), 5);
    const ema10 = calculateEMA(closes.slice(-20), 10);
    const rsi14 = calculateRSI(closes.slice(-15), 14);
    const volatility14 = calculateVolatility(closes, 14);

    const momentumOscillator =
      sma5 === 0 ? 0 : (latest - sma5) / sma5 + (latest - sma10) / sma10;

    return {
      priceChange1d,
      priceChange7d,
      sma5,
      sma10,
      ema5,
      ema10,
      rsi14,
      volatility14,
      latestClose: latest,
      momentumOscillator,
    };
  }
}
