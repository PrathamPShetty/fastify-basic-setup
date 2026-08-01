import { Type } from '@sinclair/typebox';
import type { FastifyInstance } from 'fastify';

const HealthResponse = Type.Object({
  status: Type.String(),
  uptime: Type.Number(),
  timestamp: Type.String(),
});

export default async function healthRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    '/health',
    {
      schema: {
        response: { 200: HealthResponse, 503: HealthResponse },
      },
    },
    async (_request, reply) => {
      const body = {
        status: 'ok',
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
      };

      try {
        await fastify.prisma.$queryRaw`SELECT 1`;
        await fastify.redis.ping();
      } catch {
        return reply.status(503).send({ ...body, status: 'unavailable' });
      }

      return reply.send(body);
    },
  );
}
