import { INestApplication, Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(private readonly configService: ConfigService) {
    const environment = configService.get<string>('app.environment', 'development');
    const logLevels: (Prisma.LogLevel | Prisma.LogDefinition)[] =
      environment === 'development' ? ['query', 'error', 'warn'] : ['error', 'warn'];

    super({
      datasources: {
        db: {
          url: configService.get<string>('database.url'),
        },
      },
      log: logLevels,
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async enableShutdownHooks(app: INestApplication): Promise<void> {
    this.$on('beforeExit', async () => {
      await app.close();
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
