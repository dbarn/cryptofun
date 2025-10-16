import { getDb } from '../config/database';
import { Asset } from '../types';

export class AssetRepository {
  getTrackedAssets(): Asset[] {
    const db = getDb();
    const stmt = db.prepare('SELECT id, name FROM assets ORDER BY id ASC');
    return stmt.all() as Asset[];
  }

  findById(assetId: string): Asset | null {
    const db = getDb();
    const stmt = db.prepare('SELECT id, name FROM assets WHERE id = ?');
    const row = stmt.get(assetId) as Asset | undefined;
    return row ?? null;
  }

  addAsset(asset: Asset): void {
    const db = getDb();
    const stmt = db.prepare('INSERT OR IGNORE INTO assets (id, name) VALUES (?, ?)');
    stmt.run(asset.id, asset.name);
  }
}
