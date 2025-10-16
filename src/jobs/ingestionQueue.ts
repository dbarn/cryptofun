import { addDays } from 'date-fns';
import { Queue, QueueScheduler, Worker, JobsOptions, WorkerOptions, QueueOptions } from 'bullmq';
import { IngestionService } from '../services/ingestionService';

export type IngestionJobData =
  | {
      type: 'historical';
      assetId: string;
      from: string;
      to: string;
    }
  | {
      type: 'daily';
      assetId: string;
      lookbackDays?: number;
    };

export interface IngestionQueueOptions {
  name: string;
  connection: QueueOptions['connection'];
  prefix?: string;
}

export class IngestionQueueManager {
  private readonly queue: Queue<IngestionJobData>;
  private readonly scheduler: QueueScheduler;

  constructor(private readonly options: IngestionQueueOptions) {
    this.queue = new Queue<IngestionJobData>(options.name, {
      connection: options.connection,
      prefix: options.prefix
    });
    this.scheduler = new QueueScheduler(options.name, {
      connection: options.connection,
      prefix: options.prefix
    });
    void this.scheduler.waitUntilReady().catch(() => undefined);
  }

  async enqueueHistorical(assetId: string, from: Date, to: Date, options?: JobsOptions) {
    const jobOptions: JobsOptions = {
      removeOnComplete: 1000,
      removeOnFail: 1000,
      ...(options ?? {})
    };

    await this.queue.add(
      'historical',
      {
        type: 'historical',
        assetId,
        from: from.toISOString(),
        to: to.toISOString()
      },
      jobOptions
    );
  }

  async enqueueDailyRefresh(assetId: string, lookbackDays = 1, options?: JobsOptions) {
    const jobOptions: JobsOptions = {
      removeOnComplete: 1000,
      removeOnFail: 1000,
      ...(options ?? {})
    };

    await this.queue.add(
      'daily',
      {
        type: 'daily',
        assetId,
        lookbackDays
      },
      jobOptions
    );
  }

  async scheduleDailyRecurring(assetId: string, lookbackDays = 1) {
    await this.enqueueDailyRefresh(assetId, lookbackDays, {
      jobId: `daily:${assetId}`,
      repeat: {
        every: 24 * 60 * 60 * 1000
      }
    });
  }

  createWorker(service: IngestionService, workerOptions?: WorkerOptions) {
    return new Worker<IngestionJobData>(
      this.options.name,
      async (job) => {
        if (job.data.type === 'historical') {
          await service.backfillHistoricalData(job.data.assetId, new Date(job.data.from), new Date(job.data.to));
        } else {
          const lookbackDays = job.data.lookbackDays ?? 1;
          const from = addDays(new Date(), -lookbackDays);
          const to = new Date();
          await service.backfillHistoricalData(job.data.assetId, from, to);
        }
      },
      {
        connection: this.options.connection,
        prefix: this.options.prefix,
        ...(workerOptions ?? {})
      }
    );
  }

  async close() {
    const results = await Promise.allSettled([this.scheduler.close(), this.queue.close()]);
    const rejection = results.find((result) => result.status === 'rejected');
    if (rejection && rejection.status === 'rejected') {
      throw rejection.reason;
    }
  }
}
