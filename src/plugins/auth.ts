import jwt from '@fastify/jwt';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import { config } from '../config/env.js';
import { UnauthorizedError } from '../lib/errors.js';

async function authPlugin(fastify: FastifyInstance): Promise<void> {
  await fastify.register(jwt, {
    secret: config.jwt.secret,
    sign: { expiresIn: config.jwt.accessExpiresIn },
  });

  fastify.decorate('authenticate', async (request: FastifyRequest, _reply: FastifyReply) => {
    try {
      await request.jwtVerify();
    } catch {
      throw new UnauthorizedError('Missing or invalid access token');
    }
  });
}

export default fp(authPlugin, { name: 'auth' });
