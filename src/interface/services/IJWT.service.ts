import { UserRole } from "../../type/auth";
export interface IJWTServices {

  createTokens(
    userId: string,
    role: UserRole,
    additionalPayload?: Record<string, any>
): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresAt: Date;
  }>;

  createAccessToken(
    userId: string,
    role: UserRole
  ): Promise<string>;

  validateRefreshToken(
    token: string,
    role: UserRole
  ): Promise<{ userId: string; payload: any }>;

  rotateRefreshToken(
    oldToken: string,
    userId: string,
    role: UserRole,
    additionalPayload?: Record<string, any>
  ): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresAt: Date;
  }>;

  revokeRefreshToken(token: string, role: UserRole): Promise<void>;
}
