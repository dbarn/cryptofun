import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const ConfigSchema = z.object({
  PORT: z.coerce.number().default(3000),
  ASSETS: z.string().default('bitcoin,ethereum'),
  QUOTE_CURRENCY: z.string().default('usd'),
  COINGECKO_BASE_URL: z.string().default('https://api.coingecko.com/api/v3'),
  PROVIDER_RATE_LIMIT_MAX_REQUESTS: z.coerce.number().default(8),
  PROVIDER_RATE_LIMIT_PER_SECONDS: z.coerce.number().default(1),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  BULLMQ_PREFIX: z.string().default('crypto-ingestion'),
  HISTORICAL_LOOKBACK_DAYS: z.coerce.number().default(30)
});

const rawConfig = ConfigSchema.parse(process.env);

export interface ProviderRateLimit {
  maxRequests: number;
  perSeconds: number;
}

export interface ProviderConfig {
  baseUrl: string;
  rateLimit: ProviderRateLimit;
  quoteCurrency: string;
}

export interface JobsConfig {
  historicalLookbackDays: number;
}

export interface AppConfig {
  port: number;
  assets: string[];
  provider: ProviderConfig;
  redisUrl: string;
  bullMqPrefix: string;
  jobs: JobsConfig;
}

export const config: AppConfig = {
  port: rawConfig.PORT,
  assets: rawConfig.ASSETS.split(',').map((asset) => asset.trim()).filter(Boolean),
  provider: {
    baseUrl: rawConfig.COINGECKO_BASE_URL,
    quoteCurrency: rawConfig.QUOTE_CURRENCY,
    rateLimit: {
      maxRequests: rawConfig.PROVIDER_RATE_LIMIT_MAX_REQUESTS,
      perSeconds: rawConfig.PROVIDER_RATE_LIMIT_PER_SECONDS
    }
  },
  redisUrl: rawConfig.REDIS_URL,
  bullMqPrefix: rawConfig.BULLMQ_PREFIX,
  jobs: {
    historicalLookbackDays: rawConfig.HISTORICAL_LOOKBACK_DAYS
  }
};
