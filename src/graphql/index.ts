import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import mercurius from 'mercurius';
import { config } from '../config/env.js';
import { buildContextFactory } from './context.js';
import { resolvers } from './resolvers.js';
import { typeDefs } from './schema.js';

async function graphqlPlugin(fastify: FastifyInstance): Promise<void> {
  await fastify.register(mercurius, {
    schema: typeDefs,
    resolvers,
    path: '/graphql',
    graphiql: !config.isProduction,
    context: buildContextFactory(fastify),
  });
}

export default fp(graphqlPlugin, { name: 'graphql', dependencies: ['prisma', 'auth'] });
