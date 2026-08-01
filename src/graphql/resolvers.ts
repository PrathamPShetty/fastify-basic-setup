import { ErrorWithProps } from 'mercurius';
import { AppError, BadRequestError, UnauthorizedError } from '../lib/errors.js';
import type { GraphQLContext } from './context.js';

function rethrow(error: unknown): never {
  if (error instanceof AppError) {
    throw new ErrorWithProps(
      error.message,
      { code: error.code, statusCode: error.statusCode },
      error.statusCode,
    );
  }
  throw error;
}

function requireUserId(context: GraphQLContext): string {
  if (!context.userId) {
    rethrow(new UnauthorizedError('Missing or invalid access token'));
  }
  return context.userId;
}

export const resolvers = {
  Query: {
    health: () => 'ok',

    me: async (_parent: unknown, _args: unknown, context: GraphQLContext) => {
      const userId = requireUserId(context);
      return context.services.user.getById(userId).catch(rethrow);
    },
  },

  Mutation: {
    signup: async (
      _parent: unknown,
      args: { email: string; password: string; name?: string | null },
      context: GraphQLContext,
    ) => {
      // REST enforces this via the TypeBox body schema; GraphQL args need an explicit check.
      if (args.password.length < 8) {
        rethrow(new BadRequestError('Password must be at least 8 characters', 'VALIDATION_ERROR'));
      }
      return context.services.auth
        .signup({ email: args.email, password: args.password, name: args.name ?? undefined })
        .catch(rethrow);
    },

    login: async (
      _parent: unknown,
      args: { email: string; password: string },
      context: GraphQLContext,
    ) => {
      return context.services.auth.login(args).catch(rethrow);
    },

    refresh: async (
      _parent: unknown,
      args: { refreshToken: string },
      context: GraphQLContext,
    ) => {
      return context.services.auth.refresh(args.refreshToken).catch(rethrow);
    },

    logout: async (
      _parent: unknown,
      args: { refreshToken: string },
      context: GraphQLContext,
    ) => {
      await context.services.auth.logout(args.refreshToken).catch(rethrow);
      return true;
    },
  },
};
