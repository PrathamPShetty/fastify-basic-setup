import type { FastifyReply, FastifyRequest } from 'fastify';
import type { LoginBodyType, RefreshBodyType, SignupBodyType } from './auth.schemas.js';
import type { AuthService } from './auth.service.js';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  signup = async (
    request: FastifyRequest<{ Body: SignupBodyType }>,
    reply: FastifyReply,
  ): Promise<void> => {
    const session = await this.authService.signup(request.body);
    return reply.status(201).send(session);
  };

  login = async (
    request: FastifyRequest<{ Body: LoginBodyType }>,
    reply: FastifyReply,
  ): Promise<void> => {
    const session = await this.authService.login(request.body);
    return reply.send(session);
  };

  refresh = async (
    request: FastifyRequest<{ Body: RefreshBodyType }>,
    reply: FastifyReply,
  ): Promise<void> => {
    const tokens = await this.authService.refresh(request.body.refreshToken);
    return reply.send(tokens);
  };

  logout = async (
    request: FastifyRequest<{ Body: RefreshBodyType }>,
    reply: FastifyReply,
  ): Promise<void> => {
    await this.authService.logout(request.body.refreshToken);
    return reply.status(204).send();
  };
}
