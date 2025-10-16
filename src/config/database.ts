import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

import { Asset, PriceCandle } from '../types';

const DATA_DIR = path.join(__dirname, '../../data');
const DB_PATH = path.join(DATA_DIR, 'recommendations.sqlite');

let dbInstance: Database.Database | null = null;

function ensureDataDirectory(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function getDb(): Database.Database {
  if (!dbInstance) {
    ensureDataDirectory();
    dbInstance = new Database(DB_PATH);
    dbInstance.pragma('journal_mode = WAL');
  }

  return dbInstance;
}

function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

function generateSyntheticHistory(asset: Asset, startPrice: number): PriceCandle[] {
  const candles: PriceCandle[] = [];
  let price = startPrice;

  for (let i = 60; i >= 0; i -= 1) {
    const date = new Date();
    date.setDate(date.getDate() - i);

    const change = (Math.random() - 0.5) * 0.04; // +/-2%
    price = price * (1 + change);
    const high = price * (1 + Math.random() * 0.01);
    const low = price * (1 - Math.random() * 0.01);
    const open = price * (1 - change / 2);
    const close = price;
    const volume = Math.abs(change) * 1000 + 500 + Math.random() * 100;

    candles.push({
      date: formatDate(date),
      open,
      high,
      low,
      close,
      volume,
    });
  }

  return candles;
}

function seedAssets(db: Database.Database): void {
  const assets: Asset[] = [
    { id: 'BTC', name: 'Bitcoin' },
    { id: 'ETH', name: 'Ethereum' },
    { id: 'AAPL', name: 'Apple Inc.' },
  ];

  const insert = db.prepare(
    'INSERT OR IGNORE INTO assets (id, name) VALUES (@id, @name)'
  );

  assets.forEach((asset) => insert.run(asset));

  const priceInsert = db.prepare(
    'INSERT OR IGNORE INTO price_history (asset_id, date, open, high, low, close, volume) VALUES (@assetId, @date, @open, @high, @low, @close, @volume)'
  );

  const assetToStartPrice: Record<string, number> = {
    BTC: 52000,
    ETH: 3100,
    AAPL: 170,
  };

  for (const asset of assets) {
    const existing = db
      .prepare('SELECT COUNT(1) as count FROM price_history WHERE asset_id = ?')
      .get(asset.id) as { count: number };

    if (existing.count > 0) {
      continue;
    }

    const candles = generateSyntheticHistory(asset, assetToStartPrice[asset.id]);
    candles.forEach((candle) =>
      priceInsert.run({
        assetId: asset.id,
        date: candle.date,
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
        volume: candle.volume,
      })
    );
  }
}

export function initializeDatabase(): void {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS assets (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS price_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      asset_id TEXT NOT NULL,
      date TEXT NOT NULL,
      open REAL NOT NULL,
      high REAL NOT NULL,
      low REAL NOT NULL,
      close REAL NOT NULL,
      volume REAL NOT NULL,
      UNIQUE(asset_id, date),
      FOREIGN KEY(asset_id) REFERENCES assets(id)
    );

    CREATE TABLE IF NOT EXISTS recommendations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      asset_id TEXT NOT NULL,
      generated_at TEXT NOT NULL,
      signal TEXT NOT NULL,
      confidence REAL NOT NULL,
      rationale TEXT NOT NULL,
      features TEXT NOT NULL,
      risk_level TEXT NOT NULL,
      expected_return REAL NOT NULL,
      metadata TEXT NOT NULL,
      FOREIGN KEY(asset_id) REFERENCES assets(id)
    );
  `);

  seedAssets(db);
}

export function resetRecommendations(): void {
  const db = getDb();
  db.exec('DELETE FROM recommendations');
}

export function resetAllData(): void {
  const db = getDb();
  db.exec('DELETE FROM recommendations');
  db.exec('DELETE FROM price_history');
  db.exec('DELETE FROM assets');
  seedAssets(db);
}
