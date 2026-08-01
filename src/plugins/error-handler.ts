import { Prisma } from '@prisma/client';
import type { FastifyError, FastifyInstance } from 'fastify';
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
  fastify.setErrorHandler((rawError: unknown, request, reply) => {
    if (rawError instanceof AppError) {
      return reply
        .status(rawError.statusCode)
        .send(envelope(rawError.statusCode, rawError.code, rawError.message, rawError.details));
    }

    if (rawError instanceof Prisma.PrismaClientKnownRequestError) {
      if (rawError.code === 'P2002') {
        return reply.status(409).send(envelope(409, 'CONFLICT', 'Resource already exists'));
      }
      if (rawError.code === 'P2025') {
        return reply.status(404).send(envelope(404, 'NOT_FOUND', 'Resource not found'));
      }
    }

    const error = rawError as FastifyError;

    if (error.validation) {
      return reply
        .status(400)
        .send(envelope(400, 'VALIDATION_ERROR', 'Request validation failed', error.validation));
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
