import type { User } from '@prisma/client';
import { config } from '../../config/env.js';
import { ConflictError, UnauthorizedError } from '../../lib/errors.js';
import { hashPassword, verifyPassword } from '../../lib/password.js';
import { generateRefreshToken, hashToken } from '../../lib/tokens.js';
import type { PublicUserType } from '../user/user.schemas.js';
import { toPublicUser } from '../user/user.service.js';
import type { UserRepository } from '../user/user.repository.js';
import type { RefreshTokenRepository } from './refresh-token.repository.js';

export interface AuthSession {
  user: PublicUserType;
  accessToken: string;
  refreshToken: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

type SignAccessToken = (payload: { sub: string; email: string }) => string;

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly refreshTokens: RefreshTokenRepository,
    private readonly signAccessToken: SignAccessToken,
  ) {}

  async signup(input: { email: string; password: string; name?: string }): Promise<AuthSession> {
    const existing = await this.users.findByEmail(input.email);
    if (existing) {
      throw new ConflictError('Email already registered', 'EMAIL_TAKEN');
    }

    const passwordHash = await hashPassword(input.password);
    const user = await this.users.create({
      email: input.email,
      passwordHash,
      name: input.name ?? null,
    });

    return this.createSession(user);
  }

  async login(input: { email: string; password: string }): Promise<AuthSession> {
    const user = await this.users.findByEmail(input.email);
    // Same error for unknown email and wrong password — no account enumeration.
    if (!user || !(await verifyPassword(user.passwordHash, input.password))) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    return this.createSession(user);
  }

  async refresh(refreshToken: string): Promise<TokenPair> {
    const stored = await this.refreshTokens.findByTokenHash(hashToken(refreshToken));

    if (!stored || stored.expiresAt < new Date()) {
      throw new UnauthorizedError('Invalid or expired refresh token', 'INVALID_REFRESH_TOKEN');
    }

    if (stored.revokedAt) {
      // Reuse of a rotated token — treat as compromise and revoke the whole family.
      await this.refreshTokens.revokeAllForUser(stored.userId);
      throw new UnauthorizedError('Invalid or expired refresh token', 'INVALID_REFRESH_TOKEN');
    }

    const user = await this.users.findById(stored.userId);
    if (!user) {
      throw new UnauthorizedError('Invalid or expired refresh token', 'INVALID_REFRESH_TOKEN');
    }

    await this.refreshTokens.revoke(stored.id);
    return this.issueTokens(user);
  }

  async logout(refreshToken: string): Promise<void> {
    const stored = await this.refreshTokens.findByTokenHash(hashToken(refreshToken));
    if (stored && !stored.revokedAt) {
      await this.refreshTokens.revoke(stored.id);
    }
    // Unknown or already-revoked tokens are a no-op: logout is idempotent.
  }

  private async createSession(user: User): Promise<AuthSession> {
    const tokens = await this.issueTokens(user);
    return { user: toPublicUser(user), ...tokens };
  }

  private async issueTokens(user: User): Promise<TokenPair> {
    const accessToken = this.signAccessToken({ sub: user.id, email: user.email });

    const refreshToken = generateRefreshToken();
    const expiresAt = new Date(Date.now() + config.refreshTokenTtlDays * 24 * 60 * 60 * 1000);
    await this.refreshTokens.create({
      tokenHash: hashToken(refreshToken),
      userId: user.id,
      expiresAt,
    });

    return { accessToken, refreshToken };
  }
}
