// src/interface/repositories/IRefreshToken.repository.ts

import { IRefreshToken } from "../../models/refreshToken.model";
import BaseRepository from "../../repositories/base.repository";
import { UserRole } from "../../type/auth";
export interface IRefreshTokenRepository
  extends BaseRepository<IRefreshToken> {

  findByTokenHash(
    tokenHash: string,
    role: UserRole
  ): Promise<IRefreshToken | null>;

  findByUserId(
    userId: string,
    role: UserRole
  ): Promise<IRefreshToken | null>;

  revokeToken(
    tokenHash: string,
    role: UserRole
  ): Promise<void>;

  deleteAllByUser(
    userId: string,
    role: UserRole
  ): Promise<void>;
}
