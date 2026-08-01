import type { FastifyServerOptions } from 'fastify';
import { config } from './env.js';

const redact = {
  paths: [
    'req.headers.authorization',
    '*.password',
    '*.passwordHash',
    '*.refreshToken',
    '*.accessToken',
  ],
  censor: '[redacted]',
};

export function buildLoggerOptions(): FastifyServerOptions['logger'] {
  if (config.isTest) {
    return false;
  }

  if (config.isProduction) {
    return { level: config.logLevel, redact };
  }

  return {
    level: config.logLevel,
    redact,
    transport: {
      target: 'pino-pretty',
      options: { translateTime: 'HH:MM:ss', ignore: 'pid,hostname' },
    },
  };
}
