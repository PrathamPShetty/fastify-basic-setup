import Fastify, { type FastifyInstance } from 'fastify';
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import { buildLoggerOptions } from './config/logger.js';
import graphqlPlugin from './graphql/index.js';
import healthRoutes from './modules/health/health.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import userRoutes from './modules/user/user.routes.js';
import authPlugin from './plugins/auth.js';
import errorHandlerPlugin from './plugins/error-handler.js';
import prismaPlugin from './plugins/prisma.js';
import redisPlugin from './plugins/redis.js';
import securityPlugin from './plugins/security.js';

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: buildLoggerOptions(),
  }).withTypeProvider<TypeBoxTypeProvider>();

  // Shared plugins — order matters: infra clients first, error handler before routes.
  await app.register(prismaPlugin);
  await app.register(redisPlugin);
  await app.register(securityPlugin);
  await app.register(errorHandlerPlugin);
  await app.register(authPlugin);

  // Modules
  await app.register(healthRoutes);
  await app.register(authRoutes, { prefix: '/api/v1/auth' });
  await app.register(userRoutes, { prefix: '/api/v1/users' });

  // GraphQL transport over the same services (POST /graphql, GraphiQL in dev)
  await app.register(graphqlPlugin);

  return app;
}
