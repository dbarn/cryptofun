import request from 'supertest';

import { resetRecommendations } from '../src/config/database';
import {
  app,
  assetRepository,
  recommendationRepository,
  scheduler,
} from '../src/container';

describe('Recommendation pipeline', () => {
  beforeEach(() => {
    resetRecommendations();
  });

  it('generates daily recommendations via scheduler and exposes them via API', async () => {
    const assets = assetRepository.getTrackedAssets();
    expect(assets.length).toBeGreaterThan(0);

    const results = scheduler.run();
    expect(results).toHaveLength(assets.length);

    const targetAsset = assets[0];

    const latestResponse = await request(app)
      .get('/recommendations/latest')
      .query({ assetId: targetAsset.id });

    expect(latestResponse.status).toBe(200);
    expect(latestResponse.body.data.assetId).toBe(targetAsset.id);
    expect(latestResponse.body.data.signal).toBeDefined();
    expect(latestResponse.body.data.rationale).toContain('Agent signal');

    const historyResponse = await request(app)
      .get('/recommendations/history')
      .query({ assetId: targetAsset.id, limit: 10 });

    expect(historyResponse.status).toBe(200);
    expect(Array.isArray(historyResponse.body.data)).toBe(true);
    expect(historyResponse.body.data.length).toBeGreaterThan(0);

    const persisted = recommendationRepository.getLatest(targetAsset.id);
    expect(persisted).not.toBeNull();
    if (persisted) {
      expect(persisted.assetId).toBe(targetAsset.id);
      expect(persisted.features.priceChange1d).toEqual(
        expect.any(Number)
      );
    }
  });

  it('allows manual triggering via orchestration endpoint', async () => {
    const response = await request(app).post('/recommendations/trigger');

    expect(response.status).toBe(201);
    expect(Array.isArray(response.body.data)).toBe(true);
    expect(response.body.data.length).toBe(
      assetRepository.getTrackedAssets().length
    );
  });

  it('validates asset identifiers on recommendation lookups', async () => {
    const response = await request(app)
      .get('/recommendations/latest')
      .query({ assetId: 'UNKNOWN' });

    expect(response.status).toBe(404);
    expect(response.body.error).toContain('Unknown asset');
  });
});
