import { subDays } from 'date-fns';
import { QueueOptions } from 'bullmq';
import IORedis from 'ioredis';
import { config } from '../config';
import { CoinGeckoProvider } from '../providers/coingeckoProvider';
import { IngestionService } from '../services/ingestionService';
import { IngestionQueueManager } from './ingestionQueue';

export interface JobsBootstrap {
  queueManager: IngestionQueueManager;
  worker: ReturnType<IngestionQueueManager['createWorker']>;
  service: IngestionService;
  connection?: QueueOptions['connection'];
  redisInstance?: IORedis;
}

export interface InitializeIngestionJobsOptions {
  queueName?: string;
  connection?: QueueOptions['connection'];
  prefix?: string;
  assets: string[];
  lookbackDays: number;
  scheduleDaily?: boolean;
  now?: Date;
}

export async function initializeIngestionJobs(
  service: IngestionService,
  options: InitializeIngestionJobsOptions
): Promise<JobsBootstrap> {
  await service.ensureAssets(options.assets);

  const queueManager = new IngestionQueueManager({
    name: options.queueName ?? 'historical-ingestion',
    connection: options.connection,
    prefix: options.prefix
  });

  const worker = queueManager.createWorker(service, {
    concurrency: 2
  });

  const now = options.now ?? new Date();
  const from = subDays(now, options.lookbackDays);

  for (const asset of options.assets) {
    await queueManager.enqueueHistorical(asset, from, now);
    if (options.scheduleDaily ?? true) {
      await queueManager.scheduleDailyRecurring(asset, 1);
    }
  }

  return { queueManager, worker, service, connection: options.connection };
}

export async function initializeIngestionJobsFromConfig(): Promise<JobsBootstrap> {
  const redis = config.redisUrl ? new IORedis(config.redisUrl) : undefined;
  const provider = new CoinGeckoProvider(config.provider);
  const service = new IngestionService(provider);

  const bootstrap = await initializeIngestionJobs(service, {
    assets: config.assets,
    lookbackDays: config.jobs.historicalLookbackDays,
    queueName: 'historical-ingestion',
    prefix: config.bullMqPrefix,
    connection: redis
  });

  return { ...bootstrap, redisInstance: redis };
}

export async function shutdownIngestionJobs(bootstrap: JobsBootstrap) {
  await bootstrap.worker.close();
  await bootstrap.queueManager.close();
  if (bootstrap.redisInstance) {
    await bootstrap.redisInstance.quit();
  }
}
