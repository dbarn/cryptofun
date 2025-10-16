import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PinoLogger } from 'nestjs-pino';
import { PrismaService } from '../database/prisma.service';
import { HealthStatusDto } from './dto/health-status.dto';

@Injectable()
export class HealthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(HealthService.name);
  }

  async check(): Promise<HealthStatusDto> {
    const status: HealthStatusDto = {
      status: 'ok',
      uptime: process.uptime(),
      services: {
        database: 'ok',
      },
    };

    const environment = this.configService.get<string>('app.environment', 'development');

    if (environment === 'test') {
      return status;
    }

    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch (error) {
      this.logger.error({ err: error }, 'Database health check failed');
      status.status = 'degraded';
      status.services.database = 'unavailable';
    }

    return status;
  }
}
