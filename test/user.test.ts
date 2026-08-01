import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildTestApp, signupUser, truncateTables } from './helpers.js';

describe('GET /api/v1/users/me', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await truncateTables(app);
  });

  it('returns the authenticated user', async () => {
    const { json: session } = await signupUser(app);

    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/users/me',
      headers: { authorization: `Bearer ${session.accessToken}` },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.user.id).toBe(session.user.id);
    expect(body.user.email).toBe('test@example.com');
    expect(body.user.passwordHash).toBeUndefined();
  });

  it('rejects a missing token with 401', async () => {
    const response = await app.inject({ method: 'GET', url: '/api/v1/users/me' });

    expect(response.statusCode).toBe(401);
    expect(response.json().code).toBe('UNAUTHORIZED');
  });

  it('rejects a garbage token with 401', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/users/me',
      headers: { authorization: 'Bearer not-a-jwt' },
    });

    expect(response.statusCode).toBe(401);
  });

  it('rejects an expired token with 401', async () => {
    const { json: session } = await signupUser(app);
    const expired = app.jwt.sign(
      { sub: session.user.id, email: 'test@example.com' },
      { expiresIn: '-1s' },
    );

    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/users/me',
      headers: { authorization: `Bearer ${expired}` },
    });

    expect(response.statusCode).toBe(401);
  });
});
