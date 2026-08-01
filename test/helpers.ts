import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';

export async function buildTestApp(): Promise<FastifyInstance> {
  const app = await buildApp();
  await app.ready();
  return app;
}

export async function truncateTables(app: FastifyInstance): Promise<void> {
  await app.prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "refresh_tokens", "users" RESTART IDENTITY CASCADE',
  );
}

export async function signupUser(
  app: FastifyInstance,
  overrides: Partial<{ email: string; password: string; name: string }> = {},
) {
  const body = {
    email: 'test@example.com',
    password: 'password123',
    name: 'Test User',
    ...overrides,
  };
  const response = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/signup',
    payload: body,
  });
  return { body, response, json: response.json() };
}
