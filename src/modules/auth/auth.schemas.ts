import { type Static, Type } from '@sinclair/typebox';
import { PublicUser } from '../user/user.schemas.js';

export const SignupBody = Type.Object({
  email: Type.String({ format: 'email' }),
  password: Type.String({ minLength: 8, maxLength: 128 }),
  name: Type.Optional(Type.String({ minLength: 1, maxLength: 100 })),
});
export type SignupBodyType = Static<typeof SignupBody>;

export const LoginBody = Type.Object({
  email: Type.String({ format: 'email' }),
  password: Type.String({ minLength: 1 }),
});
export type LoginBodyType = Static<typeof LoginBody>;

export const RefreshBody = Type.Object({
  refreshToken: Type.String({ minLength: 1 }),
});
export type RefreshBodyType = Static<typeof RefreshBody>;

export const AuthTokens = Type.Object({
  accessToken: Type.String(),
  refreshToken: Type.String(),
});

export const AuthSessionResponse = Type.Object({
  user: PublicUser,
  accessToken: Type.String(),
  refreshToken: Type.String(),
});
