import { AgentRecommendation, FeatureVector } from '../types';

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export class AiAgentOrchestrator {
  requestSignal(features: FeatureVector): AgentRecommendation {
    const momentumComponent = features.priceChange1d * 0.6 + features.priceChange7d * 0.4;
    const trendComponent =
      (features.latestClose - features.sma10) / Math.max(features.sma10, 1e-9);
    const oscillatorComponent = features.momentumOscillator * 0.3;
    const rsiBias = (features.rsi14 - 50) / 100;

    const rawScore =
      momentumComponent * 0.5 + trendComponent * 0.3 + oscillatorComponent * 0.15 + rsiBias * 0.05;

    let signal: AgentRecommendation['signal'] = 'hold';
    if (rawScore > 0.04 && features.rsi14 < 70) {
      signal = 'buy';
    } else if (rawScore < -0.04 && features.rsi14 > 30) {
      signal = 'sell';
    }

    const baseConfidence = Math.tanh(Math.abs(rawScore) * 3);
    const volatilityPenalty = clamp(features.volatility14 * 2.2, 0, 0.35);
    const confidence = clamp(0.5 + baseConfidence - volatilityPenalty, 0.05, 0.99);

    const rationaleParts = [
      `Momentum ${(momentumComponent * 100).toFixed(2)}bps`,
      `Trend ${(trendComponent * 100).toFixed(2)}bps`,
      `RSI ${(features.rsi14).toFixed(1)}`,
      `Vol ${(features.volatility14 * 100).toFixed(2)}%`,
    ];

    return {
      signal,
      confidence,
      rationale: `Agent signal ${signal.toUpperCase()} with score ${rawScore.toFixed(3)} | ${rationaleParts.join(', ')}`,
    };
  }
}
