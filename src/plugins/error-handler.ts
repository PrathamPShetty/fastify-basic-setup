import { Prisma } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { AppError } from '../lib/errors.js';
import { config } from '../config/env.js';

interface ErrorEnvelope {
  statusCode: number;
  code: string;
  message: string;
  details: unknown;
}

function envelope(statusCode: number, code: string, message: string, details: unknown = null) {
  return { statusCode, code, message, details } satisfies ErrorEnvelope;
}

async function errorHandlerPlugin(fastify: FastifyInstance): Promise<void> {
  fastify.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      return reply
        .status(error.statusCode)
        .send(envelope(error.statusCode, error.code, error.message, error.details));
    }

    if (error.validation) {
      return reply
        .status(400)
        .send(envelope(400, 'VALIDATION_ERROR', 'Request validation failed', error.validation));
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        return reply.status(409).send(envelope(409, 'CONFLICT', 'Resource already exists'));
      }
      if (error.code === 'P2025') {
        return reply.status(404).send(envelope(404, 'NOT_FOUND', 'Resource not found'));
      }
    }

    // @fastify/jwt errors carry a statusCode (401) and a code starting with FST_JWT
    if (typeof error.code === 'string' && error.code.startsWith('FST_JWT')) {
      return reply
        .status(401)
        .send(envelope(401, 'UNAUTHORIZED', 'Missing or invalid access token'));
    }

    if (error.statusCode && error.statusCode < 500) {
      return reply
        .status(error.statusCode)
        .send(envelope(error.statusCode, error.code ?? 'BAD_REQUEST', error.message));
    }

    request.log.error({ err: error }, 'Unhandled error');
    const message = config.isProduction ? 'Internal server error' : error.message;
    return reply.status(500).send(envelope(500, 'INTERNAL_SERVER_ERROR', message));
  });

  fastify.setNotFoundHandler((request, reply) => {
    reply
      .status(404)
      .send(envelope(404, 'NOT_FOUND', `Route ${request.method} ${request.url} not found`));
  });
}

export default fp(errorHandlerPlugin, { name: 'error-handler' });
