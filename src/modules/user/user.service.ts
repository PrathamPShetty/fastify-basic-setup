import type { User } from '@prisma/client';
import { NotFoundError } from '../../lib/errors.js';
import type { PublicUserType } from './user.schemas.js';
import type { UserRepository } from './user.repository.js';

export function toPublicUser(user: User): PublicUserType {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    createdAt: user.createdAt.toISOString(),
  };
}

export class UserService {
  constructor(private readonly users: UserRepository) {}

  async getById(id: string): Promise<PublicUserType> {
    const user = await this.users.findById(id);
    if (!user) {
      throw new NotFoundError('User not found', 'USER_NOT_FOUND');
    }
    return toPublicUser(user);
  }
}
