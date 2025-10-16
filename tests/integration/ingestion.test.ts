import request from 'supertest';
import nock from 'nock';
import IORedisMock from 'ioredis-mock';
import { prisma } from '../../src/db/client';
import { applyMigrations, resetDatabase } from '../utils/migrate';
import { CoinGeckoProvider } from '../../src/providers/coingeckoProvider';
import { IngestionService } from '../../src/services/ingestionService';
import { IngestionQueueManager } from '../../src/jobs/ingestionQueue';
import { createApp } from '../../src/app';
import { ProviderConfig } from '../../src/config';

const baseUrl = 'https://coingecko.test/api/v3';

const providerConfig: ProviderConfig = {
  baseUrl,
  quoteCurrency: 'usd',
  rateLimit: {
    maxRequests: 5,
    perSeconds: 1
  }
};

describe('Crypto ingestion flow', () => {
  let service: IngestionService;
  let queueManager: IngestionQueueManager;
  let redis: IORedisMock;

  beforeAll(async () => {
    await applyMigrations();
  });

  beforeEach(async () => {
    await resetDatabase();
    nock.cleanAll();

    redis = new IORedisMock();
    const provider = new CoinGeckoProvider(providerConfig);
    service = new IngestionService(provider);
    queueManager = new IngestionQueueManager({
      name: 'test-queue',
      connection: redis,
      prefix: 'test'
    });
  });

  afterEach(async () => {
    await queueManager.close();
    redis.disconnect();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('ingests historical data and exposes it through the API', async () => {
    const from = new Date('2024-01-01T00:00:00Z');
    const hourLater = new Date('2024-01-01T01:00:00Z');
    const to = new Date('2024-01-01T02:00:00Z');

    nock('https://coingecko.test')
      .get('/api/v3/coins/bitcoin')
      .reply(200, {
        id: 'bitcoin',
        symbol: 'btc',
        name: 'Bitcoin'
      })
      .get('/api/v3/coins/bitcoin/ohlc')
      .query(true)
      .reply(200, [
        [from.getTime(), 100, 110, 90, 105],
        [hourLater.getTime(), 105, 115, 95, 110]
      ])
      .get('/api/v3/coins/bitcoin/market_chart/range')
      .query(true)
      .reply(200, {
        total_volumes: [
          [from.getTime(), 1000],
          [hourLater.getTime(), 1500]
        ]
      });

    await service.ensureAsset('bitcoin');

    const worker = queueManager.createWorker(service, { concurrency: 1 });
    await worker.waitUntilReady();

    const completionPromise = new Promise<void>((resolve, reject) => {
      worker.once('completed', () => resolve());
      worker.once('failed', (_job, err) => reject(err));
    });

    await queueManager.enqueueHistorical('bitcoin', from, to);

    await completionPromise;

    await worker.close();

    const app = createApp({ ingestionService: service });
    const response = await request(app)
      .get(`/assets/bitcoin/ohlcv`)
      .query({ start: from.toISOString(), end: to.toISOString() })
      .expect(200);

    expect(response.body.data).toHaveLength(2);
    expect(response.body.data[0]).toEqual(
      expect.objectContaining({
        timestamp: from.toISOString(),
        open: 100,
        high: 110,
        low: 90,
        close: 105,
        volume: 1000
      })
    );

    expect(response.body.data[1]).toEqual(
      expect.objectContaining({
        timestamp: hourLater.toISOString(),
        open: 105,
        high: 115,
        low: 95,
        close: 110,
        volume: 1500
      })
    );

    expect(nock.isDone()).toBe(true);
  });
});
