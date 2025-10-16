import cron, { ScheduledTask } from 'node-cron';

import { AssetRepository } from '../repositories/AssetRepository';
import { RecommendationEngine } from '../services/RecommendationEngine';
import { StoredRecommendation } from '../types';

export class DailyScheduler {
  private task: ScheduledTask | null = null;

  constructor(
    private readonly recommendationEngine: RecommendationEngine,
    private readonly assetRepository: AssetRepository,
    private readonly cronExpression = '0 0 * * *'
  ) {}

  start(): void {
    if (this.task) {
      return;
    }

    this.task = cron.schedule(
      this.cronExpression,
      () => {
        try {
          this.run();
        } catch (error) {
          console.error('Daily recommendation job failed', error);
        }
      },
      { timezone: 'UTC' }
    );

    this.task.start();
  }

  stop(): void {
    if (!this.task) {
      return;
    }
    this.task.stop();
    this.task.destroy();
    this.task = null;
  }

  run(): StoredRecommendation[] {
    const assets = this.assetRepository.getTrackedAssets();
    const recommendations: StoredRecommendation[] = [];

    assets.forEach((asset) => {
      const recommendation = this.recommendationEngine.generateRecommendation(
        asset.id
      );
      recommendations.push(recommendation);
    });

    return recommendations;
  }
}
