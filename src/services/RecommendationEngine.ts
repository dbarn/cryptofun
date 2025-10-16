import { AssetRepository } from '../repositories/AssetRepository';
import { RecommendationRepository } from '../repositories/RecommendationRepository';
import { FeatureVector, RecommendationRecord, StoredRecommendation } from '../types';
import { AiAgentOrchestrator } from './AiAgentOrchestrator';
import { FeatureEngineeringService } from './FeatureEngineeringService';

const MIN_CONFIDENCE = 0.55;

function determineRiskLevel(features: FeatureVector): 'low' | 'medium' | 'high' {
  if (features.volatility14 < 0.015) {
    return 'low';
  }
  if (features.volatility14 < 0.04) {
    return 'medium';
  }
  return 'high';
}

function computeExpectedReturn(features: FeatureVector, signal: 'buy' | 'sell' | 'hold'): number {
  const momentum = features.priceChange1d + features.priceChange7d * 0.5;
  const trend =
    (features.latestClose - features.sma10) / Math.max(features.sma10, 1e-9);
  const base = momentum + trend;

  if (signal === 'buy') {
    return base * 100;
  }

  if (signal === 'sell') {
    return -base * 100;
  }

  return base * 20;
}

export class RecommendationEngine {
  constructor(
    private readonly featureEngineeringService: FeatureEngineeringService,
    private readonly aiAgent: AiAgentOrchestrator,
    private readonly recommendationRepository: RecommendationRepository,
    private readonly assetRepository: AssetRepository
  ) {}

  generateRecommendation(assetId: string): StoredRecommendation {
    const asset = this.assetRepository.findById(assetId);
    if (!asset) {
      throw new Error(`Unknown asset ${assetId}`);
    }

    const features = this.featureEngineeringService.buildFeatures(assetId);

    if (!features) {
      const fallback: RecommendationRecord = {
        assetId,
        generatedAt: new Date().toISOString(),
        signal: 'hold',
        confidence: 0.5,
        rationale: 'Insufficient historical data to compute signals',
        features: {
          priceChange1d: 0,
          priceChange7d: 0,
          sma5: 0,
          sma10: 0,
          ema5: 0,
          ema10: 0,
          rsi14: 50,
          volatility14: 0,
          latestClose: 0,
          momentumOscillator: 0,
        },
        riskLevel: 'high',
        expectedReturn: 0,
        metadata: {
          performanceWindowDays: 0,
          trailingVolatility: 0,
        },
      };
      return this.recommendationRepository.save(fallback);
    }

    const agentSignal = this.aiAgent.requestSignal(features);
    const riskLevel = determineRiskLevel(features);

    let finalSignal = agentSignal.signal;
    let finalConfidence = agentSignal.confidence;
    const rationaleSegments = [agentSignal.rationale];

    if (finalConfidence < MIN_CONFIDENCE) {
      finalSignal = 'hold';
      rationaleSegments.push(
        `Converted to HOLD because confidence ${finalConfidence.toFixed(
          2
        )} is below ${MIN_CONFIDENCE}`
      );
      finalConfidence = Math.max(finalConfidence, 0.45);
    }

    if (riskLevel === 'high') {
      rationaleSegments.push('Risk controls triggered due to elevated volatility');
      finalSignal = 'hold';
      finalConfidence = Math.min(finalConfidence, 0.6);
    }

    if (features.rsi14 > 75 && finalSignal === 'buy') {
      finalSignal = 'hold';
      rationaleSegments.push('RSI indicates overbought conditions, pausing BUY');
    }

    if (features.rsi14 < 25 && finalSignal === 'sell') {
      finalSignal = 'hold';
      rationaleSegments.push('RSI indicates oversold conditions, pausing SELL');
    }

    const expectedReturn = computeExpectedReturn(features, finalSignal);

    const recommendation: RecommendationRecord = {
      assetId,
      generatedAt: new Date().toISOString(),
      signal: finalSignal,
      confidence: Number(finalConfidence.toFixed(3)),
      rationale: rationaleSegments.join(' | '),
      features,
      riskLevel,
      expectedReturn,
      metadata: {
        performanceWindowDays: 7,
        trailingVolatility: features.volatility14,
      },
    };

    return this.recommendationRepository.save(recommendation);
  }
}
