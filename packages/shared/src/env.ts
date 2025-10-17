import { config } from 'dotenv';
import { z } from 'zod';

const isNodeEnvironment = typeof process !== 'undefined' && process.release?.name === 'node';

if (isNodeEnvironment) {
  config();
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info')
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
