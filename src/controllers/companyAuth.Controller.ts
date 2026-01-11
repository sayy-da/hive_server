
import { NextFunction,Request,Response } from "express";
import { ICompanyAuthService } from "../interface/services/ICompanyAuth.service";
import { IJWTServices } from "../interface/services/IJWT.service";
import { successResponse } from "../utils/responseCreators";
import { statusCode } from "../constants/http";
import errorCreator from "../utils/customError";
import binder from "../utils/binder";
import { refreshTokenCookieOptions } from "../config/cookie";
import { COOKIE_NAMES } from "../constants/general";
import { AuthMessage, UserMessage, ValidationMessage } from "../constants/responseMessage";
import { loginCompanyValidator, registercompanyValidator, completeRegisterValidator } from "../validators/company.validator";
import ICompanyService from "../interface/services/ICompany.service";
import { ICompany } from "../models/company.model";


class CompanyAuthController{
    constructor(
        public _companyService:ICompanyService,
        public _companyAuthService:ICompanyAuthService,
        public _jwtService:IJWTServices,
       
    ){
        binder(this)
    }

    public async register(req:Request,res:Response,next:NextFunction):Promise<void>{
        try{
        const {email} = registercompanyValidator(req.body)
        await this._companyAuthService.register(email)
        res.status(statusCode.CREATED).json(AuthMessage.RegisterOtpSent)
        }catch(error){
            next(error)
        }
    }

    public async completeRegister(req:Request, res:Response,next:NextFunction):Promise<void>{
            try {
                const {email,name,count,address,password} = completeRegisterValidator(req.body)
                                 console.log(email,name,count,address,password)
                await this._companyAuthService.completeRegister(email,name,count,address,password)
                        res.status(statusCode.CREATED).json(AuthMessage.UserRegistered)
            } catch (error) {
                next(error)
            }
    }


 public async login(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, password } = loginCompanyValidator(req.body);

    const company = await this._companyAuthService.login(email, password);
    if (!company) {
      return next(errorCreator(UserMessage.UserNotFound, statusCode.NOT_FOUND));
    }

    const companyId = String(company._id);

    const { accessToken, refreshToken } =
      await this._jwtService.createTokens(
        companyId,
        "company"
      );

    res
      .cookie(
        COOKIE_NAMES.COMPANY_REFRESH,
        refreshToken,
        refreshTokenCookieOptions
      )
      .status(statusCode.OK)
      .json(successResponse(AuthMessage.UserLoggedIn, accessToken));
  } catch (error) {
    next(error);
  }
}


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

    // Ensure the role is company (middleware already validated the token)
    // If role doesn't match, this endpoint shouldn't be called
    if (role !== "company") {
      return next(
        errorCreator(
          AuthMessage.InvalidRefreshToken + " - Wrong refresh endpoint for role: " + role,
          statusCode.UNAUTHORIZED
        )
      );
    }

    // Get the refresh token that was validated by the middleware
    // The middleware already validated it and attached it to the request
    const oldRefreshToken = (req as any).refreshToken || req.cookies[COOKIE_NAMES.COMPANY_REFRESH];

    if (!oldRefreshToken) {
      // This shouldn't happen if middleware worked correctly, but check anyway
      return next(
        errorCreator(AuthMessage.InvalidRefreshToken, statusCode.UNAUTHORIZED)
      );
    }

    // Validate refresh token matches company role (double check for security)
    await this._jwtService.validateRefreshToken(
      oldRefreshToken,
      "company"
    );

    const company = await this._companyService.getCompanyById(userId);
    if (!company) {
      return next(errorCreator(UserMessage.UserNotFound, statusCode.NOT_FOUND));
    }

    if (company.status === "inactive") {
      return next(
        errorCreator(AuthMessage.AccountInactive, statusCode.FORBIDDEN)
      );
    }

    // Rotate refresh token
    await this._jwtService.revokeRefreshToken(oldRefreshToken, "company");

    const { accessToken, refreshToken } =
      await this._jwtService.createTokens(userId, "company");

    res
      .cookie(
        COOKIE_NAMES.COMPANY_REFRESH,
        refreshToken,
        refreshTokenCookieOptions
      )
      .status(statusCode.OK)
      .json(successResponse(AuthMessage.TokenRefreshed, accessToken));
  } catch (error) {
    next(error);
  }
}


 
    public async googleAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const authUrl = this._companyAuthService.getGoogleAuthUrl();
            res.redirect(authUrl);
        } catch (error) {
            next(error);
        }
    }

    
    public async googleCallback(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { code } = req.query;

    if (!code || typeof code !== "string") {
      return next(
        errorCreator(
          AuthMessage.AuthorizationCodeMissing,
          statusCode.BAD_REQUEST
        )
      );
    }

    const company = await this._companyAuthService.handleGoogleCallback(code);

    const companyId = String(company._id);

    const { accessToken, refreshToken } =
      await this._jwtService.createTokens(
        companyId,
        "company"
      );

    res
      .cookie(
        COOKIE_NAMES.COMPANY_REFRESH,
        refreshToken,
        refreshTokenCookieOptions
      )
      .status(statusCode.OK);

    // If this is a new company created via Google OAuth, redirect to registration page
    // so they can complete their profile (name, address, count, etc.).
    if ((company as any).isNewUser) {
      return res.redirect(
        `${process.env.APP_ORIGIN || "http://localhost:5173"}/company/register?email=${encodeURIComponent(
          company.email
        )}&token=${accessToken}`
      );
    }

    // Existing company - redirect to OAuth success handler which will store token and go to dashboard
    return res.redirect(
      `${process.env.APP_ORIGIN || "http://localhost:5173"}/company/oauth-success?token=${accessToken}`
      );
  } catch (error) {
    next(error);
  }
}


    public async logout(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const refreshToken =
      req.cookies[COOKIE_NAMES.COMPANY_REFRESH];

    if (refreshToken) {
      await this._jwtService.revokeRefreshToken(refreshToken, "company");
    }

    res
      .clearCookie(
        COOKIE_NAMES.COMPANY_REFRESH,
        refreshTokenCookieOptions
      )
      .status(statusCode.OK)
      .json({ message: AuthMessage.LoggedOutSuccessfully });
  } catch (error) {
    next(error);
  }
}


    public async forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { email } = req.body;

            if (!email) {
                return next(errorCreator(AuthMessage.UserNotFound, statusCode.BAD_REQUEST));
            }

            await this._companyAuthService.forgotPassword(email);
            res.status(statusCode.OK).json({ message: AuthMessage.ForgetPasswordOtpSent });
        } catch (error) {
            next(error);
        }
    }

    public async resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { email, newPassword } = req.body;

            if (!email || !newPassword) {
                return next(errorCreator(ValidationMessage.EmailPasswordRequired, statusCode.BAD_REQUEST));
            }

            await this._companyAuthService.resetPassword(email, newPassword);
            res.status(statusCode.OK).json({ message: AuthMessage.PasswordReset });
        } catch (error) {
            next(error);
        }
    }

    public async changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const companyId = req.companyId;
            const { currentPassword, newPassword } = req.body;

            if (!companyId) {
                return next(errorCreator('Company ID is required', statusCode.UNAUTHORIZED));
            }

            if (!currentPassword || !newPassword) {
                return next(errorCreator('Current password and new password are required', statusCode.BAD_REQUEST));
            }

            await this._companyAuthService.changePassword(companyId, currentPassword, newPassword);
            res.status(statusCode.OK).json({ 
                message: 'Password changed successfully'
            });
        } catch (error) {
            next(error);
        }
    }
}


export default CompanyAuthController

