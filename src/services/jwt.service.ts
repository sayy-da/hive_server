import { Types } from "mongoose";
import { IJWTServices } from "../interface/services/IJWT.service";
import { IRefreshTokenRepository } from "../interface/repositories/IRefreshToken.repository";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyToken
} from "../utils/JWT";
import { UserRole } from "../type/auth";
import errorCreator from "../utils/customError";
import { statusCode } from "../constants/http";
import { AuthMessage } from "../constants/responseMessage";
import crypto from "crypto";

export default class JWTService implements IJWTServices {
  constructor(
    private refreshTokenRepo: IRefreshTokenRepository
  ) {}

  // Hash refresh token for secure storage
  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  // 🔐 CREATE BOTH TOKENS with rotation support
  async createTokens(
    userId: string,
    role: UserRole,
    additionalPayload?: Record<string, any>
  ): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresAt: Date;
  }> {
    const payload = {
      sub: userId,
      role: role,
      ...additionalPayload
    };

    const accessToken = generateAccessToken(payload);
    const { token: refreshToken, expiresAt } = generateRefreshToken(payload);

    // Hash and store refresh token
    const tokenHash = this.hashToken(refreshToken);
    await this.refreshTokenRepo.create({
      tokenHash,
      userId: new Types.ObjectId(userId),
      role: role,
      expiresAt
    });

    return { accessToken, refreshToken, expiresAt };
  }

  // 🔄 CREATE NEW ACCESS TOKEN
  async createAccessToken(
    userId: string,
    role: UserRole
  ): Promise<string> {
    return generateAccessToken({
      sub: userId,
      role: role
    });
  }

  // ✅ VALIDATE REFRESH TOKEN (with hashed token lookup)
  async validateRefreshToken(
    token: string,
    role: UserRole
  ): Promise<{ userId: string; payload: any }> {
    const payload = await verifyToken(token, true);

    // Verify token type
    if ((payload as any).type !== 'refresh') {
      if (process.env.NODE_ENV === 'development') {
        console.log('[validateRefreshToken] Token type check failed. Expected: refresh, Got:', (payload as any).type);
      }
      throw errorCreator(
        AuthMessage.InvalidRefreshToken,
        statusCode.UNAUTHORIZED
      );
    }

    // Verify the role matches
    if (payload.role !== role) {
      if (process.env.NODE_ENV === 'development') {
        console.log('[validateRefreshToken] Role mismatch. Expected:', role, 'Got:', payload.role);
      }
      throw errorCreator(
        AuthMessage.InvalidRefreshToken,
        statusCode.UNAUTHORIZED
      );
    }

    // Check token exists in DB (hashed)
    const tokenHash = this.hashToken(token);
    const tokenExists = await this.refreshTokenRepo.findByTokenHash(tokenHash, role);
    if (!tokenExists) {
      if (process.env.NODE_ENV === 'development') {
        console.log('[validateRefreshToken] Token not found in DB. TokenHash:', tokenHash.substring(0, 20) + '...', 'Role:', role);
        console.log('[validateRefreshToken] UserId from token:', payload.sub);
      }
      throw errorCreator(
        AuthMessage.InvalidRefreshToken,
        statusCode.UNAUTHORIZED
      );
    }

    return { userId: payload.sub || '', payload };
  }

  // 🔄 ROTATE REFRESH TOKEN (revoke old, create new)
  async rotateRefreshToken(
    oldToken: string,
    userId: string,
    role: UserRole,
    additionalPayload?: Record<string, any>
  ): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresAt: Date;
  }> {
    // Revoke old token
    const oldTokenHash = this.hashToken(oldToken);
    await this.refreshTokenRepo.revokeToken(oldTokenHash, role);

    // Create new tokens
    return this.createTokens(userId, role, additionalPayload);
  }

  // 🚫 LOGOUT / REVOKE
  async revokeRefreshToken(token: string, role: UserRole): Promise<void> {
    try {
      const tokenHash = this.hashToken(token);
      await this.refreshTokenRepo.revokeToken(tokenHash, role);
    } catch (error) {
      // If token is invalid, it's already revoked or doesn't exist
      // Silently succeed
    }
  }
}
