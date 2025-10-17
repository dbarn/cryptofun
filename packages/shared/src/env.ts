import { config } from 'dotenv';
import { z } from 'zod';

const isNodeEnvironment = typeof process !== 'undefined' && process.release?.name === 'node';

if (isNodeEnvironment) {
  config();
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_API_BASE_URL: z.string().url().optional(),
  OPENAI_MODEL: z.string().default('gpt-4o-mini'),
  AI_AGENT_DEFAULT: z.string().default('mock'),
  AI_AGENT_PREFERENCE: z.string().default('mock,openai'),
  AI_AGENT_MAX_RETRIES: z.coerce.number().int().min(0).default(1),
  AI_AGENT_RETRY_DELAY_MS: z.coerce.number().int().min(0).default(250),
  AI_AGENT_LOG_REQUESTS: z.coerce.boolean().default(true),
  AI_AGENT_LOG_RESPONSES: z.coerce.boolean().default(true)
});

export type Env = z.infer<typeof envSchema>;

type LoadEnvOptions = {
  overrides?: Partial<Record<keyof Env, unknown>>;
};

let cachedEnv: Env | null = null;

const readRuntimeEnv = (): Record<string, unknown> => {
  if (isNodeEnvironment && typeof process !== 'undefined' && process.env) {
    return process.env as Record<string, unknown>;
  }

  const globalEnv = (globalThis as unknown as { __env?: Record<string, unknown> })?.__env;
  return globalEnv ?? {};
};

export const loadEnv = (options: LoadEnvOptions = {}): Env => {
  const overrides = options.overrides ?? {};

  if (cachedEnv && Object.keys(overrides).length === 0) {
    return cachedEnv;
  }

  const parsedEnv = envSchema.parse({
    ...readRuntimeEnv(),
    ...overrides
  });

  if (Object.keys(overrides).length === 0) {
    cachedEnv = parsedEnv;
  }

  return parsedEnv;
};

export const refreshEnv = (overrides?: Partial<Record<keyof Env, unknown>>): Env => {
  cachedEnv = null;
  return loadEnv({ overrides });
};

export const env: Env = cachedEnv ?? loadEnv();

export { envSchema, isNodeEnvironment };
