import { sign, verify, JwtPayload, SignOptions } from "jsonwebtoken";
import errorCreator from "./customError";
import { statusCode } from "../constants/http";
import {
  ACCESS_TOKEN_SECRET,
  ACCESS_TOKEN_EXPIRY_MIN,
  REFRESH_TOKEN_SECRET,
  REFRESH_TOKEN_EXPIRY_DAY
} from "../constants/env";
import { AuthMessage } from "../constants/responseMessage";

/**
 * Base token generator
 */
export const generateToken = (
  payload: object,
  secret: string,
  expiresIn: string | number
): string => {
  return sign(payload, secret, { expiresIn } as SignOptions);
};

/**
 * Generate ACCESS token (short-lived)
 */
export const generateAccessToken = (payload: any): string => {
  const { password, ...safePayload } = payload;

  return generateToken(
    { ...safePayload, type: 'access' },
    ACCESS_TOKEN_SECRET,
    `${Number(ACCESS_TOKEN_EXPIRY_MIN)}m`
  );
};

/**
 * Generate REFRESH token (long-lived) - returns token and expiry date
 */
export const generateRefreshToken = (payload: any): { token: string; expiresAt: Date } => {
  const { password, ...safePayload } = payload;
  
  const expiresInDays = Number(REFRESH_TOKEN_EXPIRY_DAY);
  const token = generateToken(
    { ...safePayload, type: 'refresh' },
    REFRESH_TOKEN_SECRET,
    `${expiresInDays}d`
  );

  // Calculate expiry date (expiresInDays days from now)
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + expiresInDays);

  return { token, expiresAt };
};

/**
 * Verify access or refresh token
 */
export const verifyToken = (
  token: string,
  isRefreshToken: boolean = false
): Promise<JwtPayload> => {
  return new Promise((resolve, reject) => {
    const secret = isRefreshToken
      ? REFRESH_TOKEN_SECRET
      : ACCESS_TOKEN_SECRET;

    verify(token, secret, (err, decoded) => {
      if (err) {
        return reject(
          errorCreator(
            isRefreshToken
              ? AuthMessage.InvalidRefreshToken
              : AuthMessage.InvalidAccessToken,
            statusCode.UNAUTHORIZED
          )
        );
      }

      resolve(decoded as JwtPayload);
    });
  });
};

/**
 * Extract Bearer token from Authorization header
 */
export const extractTokenFromHeader = (
  authHeader?: string
): string | null => {
  if (!authHeader) return null;

  const [type, token] = authHeader.split(" ");
  if (type !== "Bearer" || !token) return null;

  return token;
};
