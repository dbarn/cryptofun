import { getDb } from '../config/database';
import { PriceCandle } from '../types';

export class PriceHistoryRepository {
  getRecentCandles(assetId: string, limit: number): PriceCandle[] {
    const db = getDb();
    const stmt = db.prepare(
      `SELECT date, open, high, low, close, volume
       FROM price_history
       WHERE asset_id = ?
       ORDER BY date DESC
       LIMIT ?`
    );

    const rows = stmt.all(assetId, limit) as PriceCandle[];
    return rows.reverse();
  }

  addCandle(assetId: string, candle: PriceCandle): void {
    const db = getDb();
    const stmt = db.prepare(
      `INSERT OR REPLACE INTO price_history
        (asset_id, date, open, high, low, close, volume)
       VALUES
        (@assetId, @date, @open, @high, @low, @close, @volume)`
    );

    stmt.run({ assetId, ...candle });
  }

  getLatestCandle(assetId: string): PriceCandle | null {
    const db = getDb();
    const stmt = db.prepare(
      `SELECT date, open, high, low, close, volume
       FROM price_history
       WHERE asset_id = ?
       ORDER BY date DESC
       LIMIT 1`
    );

    const row = stmt.get(assetId) as PriceCandle | undefined;
    return row ?? null;
  }
}
