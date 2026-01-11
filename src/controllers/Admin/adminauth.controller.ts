import binder from "../../utils/binder";
import { IAuthService } from "../../interface/services/admin/auth.service";
import { NextFunction, Request, Response } from "express";
import { COOKIE_NAMES } from "../../constants/general";
import { refreshTokenCookieOptions } from "../../config/cookie";
import { IJWTServices } from "../../interface/services/IJWT.service";
import { AuthMessage, AdminMessage } from "../../constants/responseMessage";
import errorCreator from "../../utils/customError";
import { statusCode } from "../../constants/http";
import { successResponse } from "../../utils/responseCreators";
import { UserRole } from "../../type/auth";

export class AdminAuthController {
  constructor(
    private _authService: IAuthService,
    private _jwtService: IJWTServices
  ) {
    binder(this);
  }

  // ================= LOGIN =================
  public async login(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return next(
          errorCreator(
            AdminMessage.EmailPasswordRequired,
            statusCode.BAD_REQUEST
          )
        );
      }

      const admin = await this._authService.login(email, password);
      if (!admin) {
        return next(
          errorCreator(AdminMessage.InvalidCredentials, statusCode.UNAUTHORIZED)
        );
      }

      // Ensure role is properly typed as UserRole
      const role = admin.role as UserRole;
      
      const { accessToken, refreshToken } =
        await this._jwtService.createTokens(
          admin._id.toString(),
          role
        );

      res
        .cookie(
          COOKIE_NAMES.ADMIN_REFRESH,
          refreshToken,
          refreshTokenCookieOptions
        )
        .status(statusCode.OK)
        .json(successResponse(AuthMessage.LoggedInSuccessfully, accessToken));
    } catch (error) {
      next(error);
    }
  }

  // ================= REFRESH TOKEN =================
  public async refresh(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.auth?.userId;
      const role = req.auth?.role;

      if (!userId || !role) {
        return next(
          errorCreator(AuthMessage.InvalidRefreshToken, statusCode.UNAUTHORIZED)
        );
      }

      // Ensure the role is admin (middleware already validated the token)
      if (role !== "admin") {
        return next(
          errorCreator(
            AuthMessage.InvalidRefreshToken + " - Wrong refresh endpoint for role: " + role,
            statusCode.UNAUTHORIZED
          )
        );
      }

      // Get the refresh token that was validated by the middleware
      // The middleware already validated it and attached it to the request
      const oldRefreshToken = (req as any).refreshToken || req.cookies[COOKIE_NAMES.ADMIN_REFRESH];

      if (!oldRefreshToken) {
        return next(
          errorCreator(AuthMessage.InvalidRefreshToken, statusCode.UNAUTHORIZED)
        );
      }

      // Validate refresh token matches admin role (double check for security)
      await this._jwtService.validateRefreshToken(oldRefreshToken, role);

      // Rotate refresh token
      await this._jwtService.revokeRefreshToken(oldRefreshToken, role);

      const { accessToken, refreshToken } =
        await this._jwtService.createTokens(userId, role);

      res
        .cookie(
          COOKIE_NAMES.ADMIN_REFRESH,
          refreshToken,
          refreshTokenCookieOptions
        )
        .status(statusCode.OK)
        .json(successResponse(AuthMessage.TokenRefreshed, accessToken));
    } catch (error) {
      next(error);
    }
  }

  // ================= LOGOUT =================
  public async logout(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const refreshToken =
        req.cookies[COOKIE_NAMES.ADMIN_REFRESH];

      if (refreshToken) {
        await this._jwtService.revokeRefreshToken(refreshToken, "admin");
      }

      res
        .clearCookie(
          COOKIE_NAMES.ADMIN_REFRESH,
          refreshTokenCookieOptions
        )
        .status(statusCode.OK)
        .json(successResponse(AuthMessage.LoggedOutSuccessfully));
    } catch (error) {
      next(error);
    }
  }
}
