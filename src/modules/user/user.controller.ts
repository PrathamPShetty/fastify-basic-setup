import type { FastifyReply, FastifyRequest } from 'fastify';
import type { UserService } from './user.service.js';

export class UserController {
  constructor(private readonly userService: UserService) {}

  me = async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const user = await this.userService.getById(request.user.sub);
    return reply.send({ user });
  };
}
