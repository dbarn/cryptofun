import { config } from './config';
import { createApp } from './app';
import { initializeIngestionJobsFromConfig, shutdownIngestionJobs } from './jobs';

async function bootstrap() {
  const jobsBootstrap = await initializeIngestionJobsFromConfig();
  const app = createApp({ ingestionService: jobsBootstrap.service });

  const server = app.listen(config.port, () => {
    console.log(`Server listening on port ${config.port}`);
  });

  const shutdown = async () => {
    await shutdownIngestionJobs(jobsBootstrap);
    server.close(() => process.exit(0));
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((error) => {
  console.error('Failed to bootstrap application', error);
  process.exit(1);
});
