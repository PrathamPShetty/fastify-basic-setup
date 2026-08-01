import { type Static, Type } from '@sinclair/typebox';

export const PublicUser = Type.Object({
  id: Type.String(),
  email: Type.String(),
  name: Type.Union([Type.String(), Type.Null()]),
  createdAt: Type.String(),
});

export type PublicUserType = Static<typeof PublicUser>;

export const MeResponse = Type.Object({
  user: PublicUser,
});
