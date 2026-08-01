import type { FastifyInstance, FastifyRequest } from 'fastify';
import { AuthService } from '../modules/auth/auth.service.js';
import { RefreshTokenRepository } from '../modules/auth/refresh-token.repository.js';
import { UserRepository } from '../modules/user/user.repository.js';
import { UserService } from '../modules/user/user.service.js';

export interface GraphQLContext {
  userId: string | null;
  services: {
    auth: AuthService;
    user: UserService;
  };
}

declare module 'mercurius' {
  interface MercuriusContext {
    userId: GraphQLContext['userId'];
    services: GraphQLContext['services'];
  }
}

export function buildContextFactory(fastify: FastifyInstance) {
  const users = new UserRepository(fastify.prisma);
  const refreshTokens = new RefreshTokenRepository(fastify.prisma);
  const services = {
    auth: new AuthService(users, refreshTokens, (payload) => fastify.jwt.sign(payload)),
    user: new UserService(users),
  };

  return async function buildContext(request: FastifyRequest): Promise<GraphQLContext> {
    let userId: string | null = null;
    if (request.headers.authorization) {
      try {
        await request.jwtVerify();
        userId = request.user.sub;
      } catch {
        // Invalid token -> anonymous context; guarded resolvers reject explicitly.
      }
    }
    return { userId, services };
  };
}
