import redis from '@fastify/redis';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { config } from '../config/env.js';

async function redisPlugin(fastify: FastifyInstance): Promise<void> {
  await fastify.register(redis, {
    url: config.redisUrl,
    // Fail fast at boot instead of queueing commands against a dead Redis.
    maxRetriesPerRequest: 2,
  });
}

export default fp(redisPlugin, { name: 'redis' });
