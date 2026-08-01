import type { FastifyInstance } from 'fastify';
import { UserController } from './user.controller.js';
import { UserRepository } from './user.repository.js';
import { MeResponse } from './user.schemas.js';
import { UserService } from './user.service.js';

export default async function userRoutes(fastify: FastifyInstance): Promise<void> {
  const repository = new UserRepository(fastify.prisma);
  const service = new UserService(repository);
  const controller = new UserController(service);

  fastify.get(
    '/me',
    {
      preHandler: [fastify.authenticate],
      schema: {
        response: { 200: MeResponse },
      },
    },
    controller.me,
  );
}
