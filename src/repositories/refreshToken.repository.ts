// src/repositories/refreshToken.repository.ts

import { Model } from "mongoose";
import BaseRepository from "./base.repository";
import { IRefreshToken } from "../models/refreshToken.model";
import { IRefreshTokenRepository } from "../interface/repositories/IRefreshToken.repository";
import { UserRole } from "../type/auth";

class RefreshTokenRepository
  extends BaseRepository<IRefreshToken>
  implements IRefreshTokenRepository {

  constructor(private refreshTokenModel: Model<IRefreshToken>) {
    super(refreshTokenModel);
  }

  async findByTokenHash(
    tokenHash: string,
    role: UserRole
  ): Promise<IRefreshToken | null> {
    return this.refreshTokenModel.findOne({ 
      tokenHash, 
      role,
      $or: [{ revokedAt: { $exists: false } }, { revokedAt: null }], // Check for non-revoked tokens
      expiresAt: { $gt: new Date() }
    });
  }

  async findByUserId(
    userId: string,
    role: UserRole
  ): Promise<IRefreshToken | null> {
    return this.refreshTokenModel.findOne({ 
      userId, 
      role,
      $or: [{ revokedAt: { $exists: false } }, { revokedAt: null }], // Check for non-revoked tokens
      expiresAt: { $gt: new Date() }
    });
  }

  async revokeToken(
    tokenHash: string,
    role: UserRole
  ): Promise<void> {
    await this.refreshTokenModel.updateOne(
      { tokenHash, role },
      { $set: { revokedAt: new Date() } }
    );
  }

  async deleteAllByUser(
    userId: string,
    role: UserRole
  ): Promise<void> {
    await this.refreshTokenModel.deleteMany({ userId, role });
  }
}

export default RefreshTokenRepository;
