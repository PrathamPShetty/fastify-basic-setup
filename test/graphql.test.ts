import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildTestApp, truncateTables } from './helpers.js';

async function gql(
  app: FastifyInstance,
  query: string,
  variables: Record<string, unknown> = {},
  token?: string,
) {
  const response = await app.inject({
    method: 'POST',
    url: '/graphql',
    headers: token ? { authorization: `Bearer ${token}` } : {},
    payload: { query, variables },
  });
  return response.json();
}

const SIGNUP = `
  mutation Signup($email: String!, $password: String!, $name: String) {
    signup(email: $email, password: $password, name: $name) {
      user { id email name }
      accessToken
      refreshToken
    }
  }
`;

describe('GraphQL /graphql', () => {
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

  it('signs up and queries me', async () => {
    const signup = await gql(app, SIGNUP, {
      email: 'gql@example.com',
      password: 'password123',
      name: 'GQL User',
    });

    expect(signup.errors).toBeUndefined();
    expect(signup.data.signup.user.email).toBe('gql@example.com');

    const me = await gql(app, 'query { me { id email } }', {}, signup.data.signup.accessToken);
    expect(me.errors).toBeUndefined();
    expect(me.data.me.email).toBe('gql@example.com');
  });

  it('rejects me without a token', async () => {
    const me = await gql(app, 'query { me { id } }');
    expect(me.errors?.[0]?.extensions?.code).toBe('UNAUTHORIZED');
  });

  it('logs in and refreshes via mutations', async () => {
    await gql(app, SIGNUP, { email: 'gql@example.com', password: 'password123' });

    const login = await gql(
      app,
      `mutation { login(email: "gql@example.com", password: "password123") {
        accessToken refreshToken
      } }`,
    );
    expect(login.errors).toBeUndefined();

    const refresh = await gql(
      app,
      `mutation Refresh($t: String!) { refresh(refreshToken: $t) { accessToken refreshToken } }`,
      { t: login.data.login.refreshToken },
    );
    expect(refresh.errors).toBeUndefined();
    expect(refresh.data.refresh.refreshToken).not.toBe(login.data.login.refreshToken);
  });

  it('maps bad credentials to INVALID_CREDENTIALS', async () => {
    const login = await gql(
      app,
      `mutation { login(email: "nobody@example.com", password: "wrong") { accessToken } }`,
    );
    expect(login.errors?.[0]?.extensions?.code).toBe('INVALID_CREDENTIALS');
  });
});
