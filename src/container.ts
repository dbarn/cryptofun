import { initializeDatabase } from './config/database';
import { createApp } from './app';
import { AssetRepository } from './repositories/AssetRepository';
import { PriceHistoryRepository } from './repositories/PriceHistoryRepository';
import { RecommendationRepository } from './repositories/RecommendationRepository';
import { DailyScheduler } from './scheduler/DailyScheduler';
import { AiAgentOrchestrator } from './services/AiAgentOrchestrator';
import { FeatureEngineeringService } from './services/FeatureEngineeringService';
import { RecommendationEngine } from './services/RecommendationEngine';

initializeDatabase();

const assetRepository = new AssetRepository();
const priceHistoryRepository = new PriceHistoryRepository();
const recommendationRepository = new RecommendationRepository();
const featureEngineeringService = new FeatureEngineeringService(
  priceHistoryRepository
);
const aiAgent = new AiAgentOrchestrator();
const recommendationEngine = new RecommendationEngine(
  featureEngineeringService,
  aiAgent,
  recommendationRepository,
  assetRepository
);
const scheduler = new DailyScheduler(recommendationEngine, assetRepository);

const app = createApp({
  assetRepository,
  recommendationRepository,
  recommendationEngine,
  scheduler,
});

export {
  app,
  scheduler,
  recommendationEngine,
  recommendationRepository,
  assetRepository,
};
