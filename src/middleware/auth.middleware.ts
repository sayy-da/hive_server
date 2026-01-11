import { NextFunction, Request, Response } from "express";
import { statusCode } from "../constants/http";
import errorCreator from "../utils/customError";
import { extractTokenFromHeader, verifyToken } from "../utils/JWT";
import { AuthMessage } from "../constants/responseMessage";
import { UserRole } from "../type/auth";

/**
 * ✅ SINGLE SOURCE OF TRUTH - Access Token Validator
 * Validates access token and attaches auth context to request
 * NO role checking here - just validation and context attachment
 */
export const accessTokenValidator = async (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  try {
    const token = extractTokenFromHeader(req.headers.authorization);

    if (!token) {
      return next(
        errorCreator(AuthMessage.InvalidAccessToken, statusCode.UNAUTHORIZED)
      );
    }

    const payload = await verifyToken(token);

    const {
      sub,
      role: rawRole,
      companyId,
      employeeRole,
    } = payload as {
      sub: string;
      role: UserRole;
      companyId?: string;
      employeeRole?: "admin" | "user";
    };

    if (!sub || !rawRole) {
      return next(
        errorCreator(AuthMessage.InvalidAccessToken, statusCode.UNAUTHORIZED)
      );
    }

    // Normalize role to ensure it matches UserRole type exactly
    const role = rawRole.trim() as UserRole;

    // ✅ Attach auth context
    req.auth = {
      userId: sub,
      role,
      companyId,
      employeeRole,
    };

    // Set companyId directly on request for convenience
    if (role === "company") {
      req.companyId = sub;
    } else if (companyId) {
      req.companyId = companyId;
    }

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * ✅ Refresh Token Validator
 * Validates refresh token from cookies and extracts user info
 * Supports all roles: admin, company, employee
 * 
 * Strategy: Try all cookie names, verify token, then use role from token to determine which cookie to use
 */
export const refreshTokenValidator = async (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  try {
    // Determine which cookie to use based on the endpoint
    // This prevents picking the wrong cookie when multiple exist
    const path = req.path || req.url || '';
    let refreshToken: string | undefined;

    if (path.includes('/admin/refresh')) {
      // Admin refresh endpoint - try admin cookie first
      refreshToken = req.cookies?.adminRefreshToken;
    } else if (path.includes('/company/refresh')) {
      // Company refresh endpoint - try company cookie first
      refreshToken = req.cookies?.companyRefreshToken;
    } else if (path.includes('/employee/refresh')) {
      // Employee refresh endpoint - try employee cookie first
      refreshToken = req.cookies?.employeeRefreshToken;
    } else {
      // Fallback: try all cookies in order (for backward compatibility)
      refreshToken =
        req.cookies?.adminRefreshToken ||
        req.cookies?.companyRefreshToken ||
        req.cookies?.employeeRefreshToken;
    }

    // Debug logging in development
    if (process.env.NODE_ENV === 'development') {
      console.log('[refreshTokenValidator] Path:', path);
      console.log('[refreshTokenValidator] All cookies:', Object.keys(req.cookies || {}));
      console.log('[refreshTokenValidator] Refresh token found:', !!refreshToken);
    }

    if (!refreshToken) {
      return next(
        errorCreator(AuthMessage.InvalidRefreshToken, statusCode.UNAUTHORIZED)
      );
    }

    const payload = await verifyToken(refreshToken, true);

    const { sub, role } = payload as {
      sub: string;
      role: UserRole;
    };

    if (!sub || !role) {
      return next(
        errorCreator(AuthMessage.InvalidRefreshToken, statusCode.UNAUTHORIZED)
      );
    }

    // ✅ Attach auth context with the validated refresh token
    req.auth = {
      userId: sub,
      role,
    };

    // Store the refresh token in the request for the controller to use
    // This ensures we use the same token that was validated
    (req as any).refreshToken = refreshToken;

    // Set companyId if it's a company role
    if (role === "company") {
      req.companyId = sub;
    }

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * ✅ Admin Token Validator (for backward compatibility)
 * Validates access token and ensures user is admin
 * Note: Use accessTokenValidator + requireRole("admin") instead for new code
 */
export const adminTokenValidator = async (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  try {
    const token = extractTokenFromHeader(req.headers.authorization);

    if (!token) {
      return next(
        errorCreator(AuthMessage.InvalidAccessToken, statusCode.UNAUTHORIZED)
      );
    }

    const payload = await verifyToken(token);

    const { sub, role } = payload as {
      sub: string;
      role: UserRole;
    };

    if (!sub || !role) {
      return next(
        errorCreator(AuthMessage.InvalidAccessToken, statusCode.UNAUTHORIZED)
      );
    }

    if (role !== "admin") {
      return next(
        errorCreator(AuthMessage.NoAccess, statusCode.FORBIDDEN)
      );
    }

    // ✅ Attach auth context
    req.auth = {
      userId: sub,
      role,
    };

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * ✅ Employee Token Validator (for backward compatibility)
 * Validates access token and ensures user is employee
 * Note: Use accessTokenValidator + requireRole("employee") instead for new code
 */
export const employeeTokenValidator = async (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  try {
    const token = extractTokenFromHeader(req.headers.authorization);

    if (!token) {
      return next(
        errorCreator(AuthMessage.InvalidAccessToken, statusCode.UNAUTHORIZED)
      );
    }

    const payload = await verifyToken(token);

    const { sub, role, companyId, employeeRole } = payload as {
      sub: string;
      role: UserRole;
      companyId?: string;
      employeeRole?: "admin" | "user";
    };

    if (!sub || !role) {
      return next(
        errorCreator(AuthMessage.InvalidAccessToken, statusCode.UNAUTHORIZED)
      );
    }

    // Verify it's an employee token
    if (role !== "employee") {
      return next(
        errorCreator(AuthMessage.NoAccess, statusCode.FORBIDDEN)
      );
    }

    if (!companyId) {
      return next(
        errorCreator(AuthMessage.NoAccess, statusCode.FORBIDDEN)
      );
    }

    // ✅ Attach auth context
    req.auth = {
      userId: sub,
      role: "employee",
      companyId,
      employeeRole,
    };

    // Set companyId directly on request for convenience
    req.companyId = companyId;

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * ✅ Employee Admin Validator
 * Validates that user is employee AND has admin role within company
 * This is for employee routes that require admin privileges within the company
 */
export const requireEmployeeAdmin = (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  if (
    req.auth?.role !== "employee" ||
    req.auth.employeeRole !== "admin"
  ) {
    return next(
      errorCreator(AuthMessage.NoAccess, statusCode.FORBIDDEN)
    );
  }

  next();
};
