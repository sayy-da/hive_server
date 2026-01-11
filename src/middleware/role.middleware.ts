import { NextFunction, Request, Response } from "express";
import errorCreator from "../utils/customError";
import { statusCode } from "../constants/http";
import { AuthMessage } from "../constants/responseMessage";
import { UserRole } from "../type/auth";

/**
 * ✅ Role-based access control
 * Ensures user has one of the allowed roles
 */
export const requireRole =
  (...allowedRoles: UserRole[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    const auth = req.auth;

    if (!auth) {
      return next(
        errorCreator(AuthMessage.NoAccess + " - No auth context", statusCode.FORBIDDEN)
      );
    }

    if (!allowedRoles.includes(auth.role)) {
      return next(
        errorCreator(
          AuthMessage.NoAccess + ` - Required roles: [${allowedRoles.join(", ")}], but got: ${auth.role}`,
          statusCode.FORBIDDEN
        )
      );
    }

    next();
  };

/**
 * ✅ Company Route Access
 * Allows: company users OR employee admins
 * This enables employee admins to access company routes
 */
export const requireCompanyOrEmployeeAdmin = (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  const auth = req.auth;

  if (!auth) {
    return next(
      errorCreator(AuthMessage.NoAccess, statusCode.FORBIDDEN)
    );
  }

  // Allow company users
  if (auth.role === "company") {
    return next();
  }

  // Allow employee admins (employees with admin role within their company)
  if (auth.role === "employee" && auth.employeeRole === "admin") {
    return next();
  }

  // Deny all others
  return next(
    errorCreator(AuthMessage.NoAccess, statusCode.FORBIDDEN)
  );
};
