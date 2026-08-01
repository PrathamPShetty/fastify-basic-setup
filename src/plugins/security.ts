import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { config } from '../config/env.js';

async function securityPlugin(fastify: FastifyInstance): Promise<void> {
  await fastify.register(cors, {
    origin: config.corsOrigin === '*' ? true : config.corsOrigin.split(','),
  });

  await fastify.register(helmet);

  // Global ceiling; auth routes set a stricter per-route limit.
  // Backed by Redis so limits hold across multiple app instances.
  await fastify.register(rateLimit, {
    global: true,
    max: 100,
    timeWindow: '1 minute',
    redis: fastify.redis,
    // Counters persist in Redis across test runs — disable limiting under test.
    allowList: () => config.isTest,
  });
}

export default fp(securityPlugin, { name: 'security', dependencies: ['redis'] });
