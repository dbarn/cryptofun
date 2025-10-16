import { getDb } from '../config/database';
import { RecommendationRecord, StoredRecommendation } from '../types';

export class RecommendationRepository {
  save(recommendation: RecommendationRecord): StoredRecommendation {
    const db = getDb();
    const stmt = db.prepare(
      `INSERT INTO recommendations
        (asset_id, generated_at, signal, confidence, rationale, features, risk_level, expected_return, metadata)
       VALUES
        (@assetId, @generatedAt, @signal, @confidence, @rationale, @features, @riskLevel, @expectedReturn, @metadata)`
    );

    const result = stmt.run({
      assetId: recommendation.assetId,
      generatedAt: recommendation.generatedAt,
      signal: recommendation.signal,
      confidence: recommendation.confidence,
      rationale: recommendation.rationale,
      features: JSON.stringify(recommendation.features),
      riskLevel: recommendation.riskLevel,
      expectedReturn: recommendation.expectedReturn,
      metadata: JSON.stringify(recommendation.metadata),
    });

    return {
      ...recommendation,
      id: Number(result.lastInsertRowid),
    };
  }

  getLatest(assetId: string): StoredRecommendation | null {
    const db = getDb();
    const stmt = db.prepare(
      `SELECT id, asset_id as assetId, generated_at as generatedAt, signal, confidence, rationale,
              features, risk_level as riskLevel, expected_return as expectedReturn, metadata
       FROM recommendations
       WHERE asset_id = ?
       ORDER BY datetime(generated_at) DESC
       LIMIT 1`
    );

    const row = stmt.get(assetId) as (StoredRecommendation & {
      features: string;
      metadata: string;
    }) | undefined;

    if (!row) {
      return null;
    }

    return {
      ...row,
      features: JSON.parse(row.features),
      metadata: JSON.parse(row.metadata),
    } as StoredRecommendation;
  }

  getHistory(assetId: string, limit = 30): StoredRecommendation[] {
    const db = getDb();
    const stmt = db.prepare(
      `SELECT id, asset_id as assetId, generated_at as generatedAt, signal, confidence, rationale,
              features, risk_level as riskLevel, expected_return as expectedReturn, metadata
       FROM recommendations
       WHERE asset_id = ?
       ORDER BY datetime(generated_at) DESC
       LIMIT ?`
    );

    const rows = stmt.all(assetId, limit) as Array<
      StoredRecommendation & { features: string; metadata: string }
    >;

    return rows.map((row) => ({
      ...row,
      features: JSON.parse(row.features),
      metadata: JSON.parse(row.metadata),
    }));
  }

  clearAll(): void {
    const db = getDb();
    db.exec('DELETE FROM recommendations');
  }
}
