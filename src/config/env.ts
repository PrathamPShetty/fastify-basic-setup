import { type Static, Type } from '@sinclair/typebox';
import envSchema from 'env-schema';

const EnvSchema = Type.Object({
  NODE_ENV: Type.Union(
    [Type.Literal('development'), Type.Literal('production'), Type.Literal('test')],
    { default: 'development' },
  ),
  HOST: Type.String({ default: '0.0.0.0' }),
  PORT: Type.Number({ default: 3000 }),
  LOG_LEVEL: Type.String({ default: 'info' }),
  DATABASE_URL: Type.String({ minLength: 1 }),
  DIRECT_URL: Type.String({ minLength: 1 }),
  REDIS_URL: Type.String({ default: 'redis://localhost:6379' }),
  JWT_SECRET: Type.String({ minLength: 32 }),
  JWT_ACCESS_EXPIRES_IN: Type.String({ default: '15m' }),
  REFRESH_TOKEN_TTL_DAYS: Type.Number({ default: 30 }),
  CORS_ORIGIN: Type.String({ default: '*' }),
});

type Env = Static<typeof EnvSchema>;

const env = envSchema<Env>({
  schema: EnvSchema,
  dotenv: process.env.NODE_ENV !== 'test',
});

export const config = Object.freeze({
  nodeEnv: env.NODE_ENV,
  isProduction: env.NODE_ENV === 'production',
  isTest: env.NODE_ENV === 'test',
  host: env.HOST,
  port: env.PORT,
  logLevel: env.LOG_LEVEL,
  databaseUrl: env.DATABASE_URL,
  directUrl: env.DIRECT_URL,
  redisUrl: env.REDIS_URL,
  jwt: Object.freeze({
    secret: env.JWT_SECRET,
    accessExpiresIn: env.JWT_ACCESS_EXPIRES_IN,
  }),
  refreshTokenTtlDays: env.REFRESH_TOKEN_TTL_DAYS,
  corsOrigin: env.CORS_ORIGIN,
});

export type AppConfig = typeof config;
