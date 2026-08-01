import type { FastifyInstance } from 'fastify';
import { UserRepository } from '../user/user.repository.js';
import { AuthController } from './auth.controller.js';
import { AuthSessionResponse, AuthTokens, LoginBody, RefreshBody, SignupBody } from './auth.schemas.js';
import { AuthService } from './auth.service.js';
import { RefreshTokenRepository } from './refresh-token.repository.js';

import { config } from '../../config/env.js';

const authRateLimit = config.isTest ? {} : { rateLimit: { max: 10, timeWindow: '1 minute' } };

export default async function authRoutes(fastify: FastifyInstance): Promise<void> {
  const users = new UserRepository(fastify.prisma);
  const refreshTokens = new RefreshTokenRepository(fastify.prisma);
  const service = new AuthService(users, refreshTokens, (payload) => fastify.jwt.sign(payload));
  const controller = new AuthController(service);

  fastify.post(
    '/signup',
    {
      config: authRateLimit,
      schema: { body: SignupBody, response: { 201: AuthSessionResponse } },
    },
    controller.signup,
  );

  fastify.post(
    '/login',
    {
      config: authRateLimit,
      schema: { body: LoginBody, response: { 200: AuthSessionResponse } },
    },
    controller.login,
  );

  fastify.post(
    '/refresh',
    {
      config: authRateLimit,
      schema: { body: RefreshBody, response: { 200: AuthTokens } },
    },
    controller.refresh,
  );

  fastify.post(
    '/logout',
    {
      config: authRateLimit,
      schema: { body: RefreshBody },
    },
    controller.logout,
  );
}
