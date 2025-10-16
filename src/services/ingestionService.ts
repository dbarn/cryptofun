import { addDays } from 'date-fns';
import { CryptoDataProvider } from '../providers/types';
import {
  upsertAsset,
  upsertProviderSyncState,
  getProviderSyncState,
  findAssetById
} from '../repositories/assetRepository';
import {
  createSnapshots,
  getLatestSnapshot,
  getSnapshots
} from '../repositories/snapshotRepository';

export const DEFAULT_PROVIDER_NAME = 'coingecko';

export class IngestionService {
  constructor(private readonly provider: CryptoDataProvider, private readonly providerName = DEFAULT_PROVIDER_NAME) {}

  async ensureAsset(assetId: string) {
    const metadata = await this.provider.fetchAssetMetadata(assetId);
    await upsertAsset({
      id: assetId,
      providerId: metadata.id,
      name: metadata.name,
      symbol: metadata.symbol,
      metadata: { provider: this.providerName }
    });
  }

  async ensureAssets(assetIds: string[]) {
    for (const assetId of assetIds) {
      await this.ensureAsset(assetId);
    }
  }

  async backfillHistoricalData(assetId: string, from: Date, to: Date) {
    if (from >= to) {
      return { count: 0 };
    }

    const existingAsset = await findAssetById(assetId);
    if (!existingAsset) {
      await this.ensureAsset(assetId);
    }

    const ohlcv = await this.provider.fetchHistoricalOHLCV({ assetId, from, to });

    const created = await createSnapshots(
      ohlcv.map((item) => ({
        assetId,
        timestamp: item.timestamp,
        open: item.open,
        high: item.high,
        low: item.low,
        close: item.close,
        volume: item.volume
      }))
    );

    await upsertProviderSyncState({
      assetId,
      provider: this.providerName,
      lastSyncedAt: to,
      metadata: {
        ingested: created.count
      }
    });

    return created;
  }

  async ingestRecentData(assetId: string, lookbackDays = 1) {
    const latest = await getLatestSnapshot(assetId);
    const from = latest ? new Date(latest.timestamp.getTime() + 1) : addDays(new Date(), -lookbackDays);
    const to = new Date();
    return this.backfillHistoricalData(assetId, from, to);
  }

  async ingestConfiguredAssets(assetIds: string[], lookbackDays: number) {
    for (const assetId of assetIds) {
      await this.ensureAsset(assetId);
      await this.backfillHistoricalData(assetId, addDays(new Date(), -lookbackDays), new Date());
    }
  }

  async getHistoricalSnapshots(params: { assetId: string; start?: Date; end?: Date }) {
    return getSnapshots(params);
  }

  async getLastSync(assetId: string) {
    return getProviderSyncState(assetId, this.providerName);
  }
}
