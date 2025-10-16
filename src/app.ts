import express, { Request, Response } from 'express';

import { AssetRepository } from './repositories/AssetRepository';
import { RecommendationRepository } from './repositories/RecommendationRepository';
import { DailyScheduler } from './scheduler/DailyScheduler';
import { RecommendationEngine } from './services/RecommendationEngine';
import { StoredRecommendation } from './types';

export type AppDependencies = {
  assetRepository: AssetRepository;
  recommendationRepository: RecommendationRepository;
  recommendationEngine: RecommendationEngine;
  scheduler: DailyScheduler;
};

type RecommendationResponse = StoredRecommendation & {
  features: Record<string, number>;
};

function serializeRecommendation(
  recommendation: StoredRecommendation
): RecommendationResponse {
  return {
    ...recommendation,
    features: recommendation.features,
  };
}

export function createApp(deps: AppDependencies) {
  const app = express();
  app.use(express.json());

  app.get('/health', (_, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/recommendations/latest', (req: Request, res: Response) => {
    const assetId = req.query.assetId as string | undefined;

    if (!assetId) {
      return res.status(400).json({ error: 'assetId query parameter is required' });
    }

    const asset = deps.assetRepository.findById(assetId);
    if (!asset) {
      return res.status(404).json({ error: `Unknown asset ${assetId}` });
    }

    const recommendation = deps.recommendationRepository.getLatest(assetId);
    if (!recommendation) {
      return res.status(404).json({ error: 'No recommendation found' });
    }

    return res.json({ data: serializeRecommendation(recommendation) });
  });

  app.get('/recommendations/history', (req: Request, res: Response) => {
    const assetId = req.query.assetId as string | undefined;
    const limitParam = req.query.limit as string | undefined;

    if (!assetId) {
      return res.status(400).json({ error: 'assetId query parameter is required' });
    }

    const asset = deps.assetRepository.findById(assetId);
    if (!asset) {
      return res.status(404).json({ error: `Unknown asset ${assetId}` });
    }

    const limit = limitParam ? Math.min(Number(limitParam), 100) : 30;
    const recommendations = deps.recommendationRepository.getHistory(assetId, limit);
    return res.json({
      data: recommendations.map((rec) => serializeRecommendation(rec)),
    });
  });

  app.post('/recommendations/trigger', (_req: Request, res: Response) => {
    const results = deps.scheduler.run();
    return res.status(201).json({
      data: results.map((rec) => serializeRecommendation(rec)),
    });
  });

  return app;
}
