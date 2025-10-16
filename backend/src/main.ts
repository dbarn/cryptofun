import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { createLogger, env, handleError } from '@project/shared';

const logger = createLogger('backend');

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const port = env.PORT;
  await app.listen(port);
  logger.info(`Backend is running on http://localhost:${port}`);
}

bootstrap().catch((error) => {
  handleError(error, logger);
  process.exit(1);
});
