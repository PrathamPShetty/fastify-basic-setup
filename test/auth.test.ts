import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildTestApp, signupUser, truncateTables } from './helpers.js';

describe('auth', () => {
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

  describe('POST /api/v1/auth/signup', () => {
    it('creates a user and returns tokens', async () => {
      const { response, json } = await signupUser(app);

      expect(response.statusCode).toBe(201);
      expect(json.user.email).toBe('test@example.com');
      expect(json.user.name).toBe('Test User');
      expect(json.user.passwordHash).toBeUndefined();
      expect(json.accessToken).toBeTypeOf('string');
      expect(json.refreshToken).toBeTypeOf('string');
    });

    it('rejects a duplicate email with 409 EMAIL_TAKEN', async () => {
      await signupUser(app);
      const { response, json } = await signupUser(app);

      expect(response.statusCode).toBe(409);
      expect(json.code).toBe('EMAIL_TAKEN');
    });

    it('rejects a short password with 400 VALIDATION_ERROR', async () => {
      const { response, json } = await signupUser(app, { password: 'short' });

      expect(response.statusCode).toBe(400);
      expect(json.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('returns tokens for valid credentials', async () => {
      await signupUser(app);
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: { email: 'test@example.com', password: 'password123' },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json().accessToken).toBeTypeOf('string');
    });

    it('rejects a wrong password with 401 INVALID_CREDENTIALS', async () => {
      await signupUser(app);
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: { email: 'test@example.com', password: 'wrong-password' },
      });

      expect(response.statusCode).toBe(401);
      expect(response.json().code).toBe('INVALID_CREDENTIALS');
    });

    it('uses the same error for an unknown email', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: { email: 'nobody@example.com', password: 'password123' },
      });

      expect(response.statusCode).toBe(401);
      expect(response.json().code).toBe('INVALID_CREDENTIALS');
    });
  });

  describe('POST /api/v1/auth/refresh', () => {
    it('rotates the refresh token', async () => {
      const { json: session } = await signupUser(app);

      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/refresh',
        payload: { refreshToken: session.refreshToken },
      });

      expect(response.statusCode).toBe(200);
      const tokens = response.json();
      expect(tokens.accessToken).toBeTypeOf('string');
      expect(tokens.refreshToken).toBeTypeOf('string');
      expect(tokens.refreshToken).not.toBe(session.refreshToken);
    });

    it('rejects reuse of a rotated token and revokes the family', async () => {
      const { json: session } = await signupUser(app);

      const first = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/refresh',
        payload: { refreshToken: session.refreshToken },
      });
      expect(first.statusCode).toBe(200);

      // Reusing the old token must fail...
      const reuse = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/refresh',
        payload: { refreshToken: session.refreshToken },
      });
      expect(reuse.statusCode).toBe(401);
      expect(reuse.json().code).toBe('INVALID_REFRESH_TOKEN');

      // ...and the whole family is revoked, so the new token is dead too.
      const afterReuse = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/refresh',
        payload: { refreshToken: first.json().refreshToken },
      });
      expect(afterReuse.statusCode).toBe(401);
    });

    it('rejects an unknown token', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/refresh',
        payload: { refreshToken: 'not-a-real-token' },
      });

      expect(response.statusCode).toBe(401);
      expect(response.json().code).toBe('INVALID_REFRESH_TOKEN');
    });
  });

  describe('POST /api/v1/auth/logout', () => {
    it('revokes the refresh token and is idempotent', async () => {
      const { json: session } = await signupUser(app);

      const logout = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/logout',
        payload: { refreshToken: session.refreshToken },
      });
      expect(logout.statusCode).toBe(204);

      const refresh = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/refresh',
        payload: { refreshToken: session.refreshToken },
      });
      expect(refresh.statusCode).toBe(401);

      const again = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/logout',
        payload: { refreshToken: session.refreshToken },
      });
      expect(again.statusCode).toBe(204);
    });
  });
});
