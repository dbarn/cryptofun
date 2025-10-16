import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { AiModule } from './ai/ai.module';
import { AssetsModule } from './assets/assets.module';
import { CoreConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';
import { FeedbackModule } from './feedback/feedback.module';
import { HealthModule } from './health/health.module';
import { NotificationsModule } from './notifications/notifications.module';
import { RecommendationsModule } from './recommendations/recommendations.module';

@Module({
  imports: [
    CoreConfigModule,
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const environment = configService.get<string>('app.environment', 'development');
        return {
          pinoHttp: {
            level: process.env.LOG_LEVEL ?? (environment === 'test' ? 'silent' : 'info'),
            transport:
              environment === 'development'
                ? {
                    target: 'pino-pretty',
                    options: {
                      singleLine: true,
                      colorize: true,
                      translateTime: 'SYS:standard',
                    },
                  }
                : undefined,
          },
        };
      },
    }),
    DatabaseModule,
    AssetsModule,
    RecommendationsModule,
    NotificationsModule,
    FeedbackModule,
    AiModule,
    HealthModule,
  ],
})
export class AppModule {}
