import { Request,Response,NextFunction } from "express";
import { IEmployeeAuthService } from "../interface/services/IEmployeeAuth.service";
import { IJWTServices } from "../interface/services/IJWT.service";
import binder from "../utils/binder";
import { completeEmployeeValidator, registerEmployeeValidator } from "../validators/employee.validator";
import { statusCode } from "../constants/http";
import { AuthMessage, CompanyMessage, EmployeeMessage, ValidationMessage } from "../constants/responseMessage";
import errorCreator from "../utils/customError";
import { COOKIE_NAMES } from "../constants/general";
import { refreshTokenCookieOptions } from "../config/cookie";


class EmployeeAuthController{
    constructor(
        public _employeeAuthService:IEmployeeAuthService,
        public _jwtService:IJWTServices
    ){
        binder(this)
    }


public async createEmployeeProfile(req:Request,res:Response,next:NextFunction){
  try {
    const {name, email, position, role} = req.body;
    const companyId = req.query.companyId as string;

    if (!name || !email || !position) {
      return next(errorCreator(EmployeeMessage.NameEmailPositionRequired, statusCode.BAD_REQUEST));
    }

    if (!companyId) {
      return next(errorCreator(CompanyMessage.CompanyIdQueryRequired, statusCode.BAD_REQUEST));
    }

    const employeeRole = (role === "admin" || role === "user") ? role : "user";

    await this._employeeAuthService.createEmployeeProfile(name, email, position, companyId, employeeRole);
    res.status(statusCode.CREATED).json({ message: CompanyMessage.EmployeeProfileCreated });
  } catch (error) {
    next(error);
  }
}

public async verifyInviteAndSetPassword(req:Request,res:Response,next:NextFunction){
  try {
    const {token, password} = req.body;

    if (!token || !password) {
      return next(errorCreator(AuthMessage.TokenAndPasswordRequired, statusCode.BAD_REQUEST));
    }

    const result = await this._employeeAuthService.verifyInviteAndSetPassword(token, password);
    
    // Set refresh token as HttpOnly cookie for auto-login
    res
      .cookie(COOKIE_NAMES.EMPLOYEE_REFRESH, result.refreshToken, refreshTokenCookieOptions)
      .status(statusCode.OK)
      .json({ 
      message: AuthMessage.PasswordSetSuccessfully,
        data: { accessToken: result.accessToken, companyId: result.companyId, email: result.email }
    });
  } catch (error) {
    next(error);
  }
}

public async login(req:Request,res:Response,next:NextFunction){
  try {
    const {email, companyId, password} = req.body;

    if (!email || !companyId || !password) {
      return next(errorCreator(ValidationMessage.EmailPasswordRequiredLogin, statusCode.BAD_REQUEST));
    }

    // Get both access and refresh tokens from service
    const result = await this._employeeAuthService.login(email, companyId, password);
    const { accessToken, refreshToken } = result;

    // Set refresh token as HttpOnly cookie
    res
      .cookie(COOKIE_NAMES.EMPLOYEE_REFRESH, refreshToken, refreshTokenCookieOptions)
      .status(statusCode.OK)
      .json({ message: AuthMessage.UserLoggedIn, data: accessToken });
    
    // Debug logging in development
    if (process.env.NODE_ENV === 'development') {
      console.log('[EmployeeLogin] Cookie set:', COOKIE_NAMES.EMPLOYEE_REFRESH, 'Options:', {
        httpOnly: refreshTokenCookieOptions.httpOnly,
        secure: refreshTokenCookieOptions.secure,
        sameSite: refreshTokenCookieOptions.sameSite,
        maxAge: refreshTokenCookieOptions.maxAge
      });
    }
  } catch (error) {
    next(error);
  }
}

public async refresh(req:Request,res:Response,next:NextFunction): Promise<void> {
  try {
    // Use the validated token from middleware (more secure)
    // Fallback to cookie if middleware didn't set it (shouldn't happen)
    const refreshToken = (req as any).refreshToken || req.cookies?.[COOKIE_NAMES.EMPLOYEE_REFRESH];
    
    if (!refreshToken) {
      return next(errorCreator(AuthMessage.InvalidRefreshToken, statusCode.UNAUTHORIZED));
    }

    // Validate and rotate refresh token
    const { userId, payload } = await this._jwtService.validateRefreshToken(refreshToken, "employee");
    
    // Debug logging in development
    if (process.env.NODE_ENV === 'development') {
      console.log('[EmployeeRefresh] Refresh token payload:', {
        userId,
        hasCompanyId: !!payload.companyId,
        companyId: payload.companyId,
        hasEmail: !!payload.email,
        hasStatus: !!payload.status,
        payloadKeys: Object.keys(payload)
      });
    }
    
    // If companyId is missing from payload, fetch it from employee profile
    let companyId = payload.companyId;
    if (!companyId) {
      console.log('[EmployeeRefresh] CompanyId missing from refresh token payload, fetching from employee profile');
      try {
        const employee = await this._employeeAuthService.getProfile(userId);
        if (employee && employee.companyId) {
          companyId = employee.companyId.toString();
          console.log('[EmployeeRefresh] CompanyId loaded from employee profile:', companyId);
        } else {
          console.error('[EmployeeRefresh] Failed to get companyId from employee profile');
        }
      } catch (error) {
        console.error('[EmployeeRefresh] Error fetching employee profile for companyId:', error);
      }
    }
    
    if (!companyId) {
      console.error('[EmployeeRefresh] CompanyId is still missing after all attempts');
    }
    
    // Rotate tokens (revoke old, create new)
    const { accessToken, refreshToken: newRefreshToken } = await this._jwtService.rotateRefreshToken(
      refreshToken,
      userId,
      "employee",
      {
        companyId: companyId || payload.companyId, // Use fetched companyId or fallback to payload
        employeeRole: payload.employeeRole,
        email: payload.email,
        status: payload.status,
        isEmailVerified: payload.isEmailVerified,
      }
    );

    // Set new refresh token cookie
    res
      .cookie(COOKIE_NAMES.EMPLOYEE_REFRESH, newRefreshToken, refreshTokenCookieOptions)
      .status(statusCode.OK)
      .json({ data: accessToken });
  } catch (error) {
    // Clear cookie on error
    res.clearCookie(COOKIE_NAMES.EMPLOYEE_REFRESH);
    next(error);
  }
}

public async logout(req:Request,res:Response,next:NextFunction): Promise<void> {
  try {
    const refreshToken = req.cookies?.[COOKIE_NAMES.EMPLOYEE_REFRESH];
    
    if (refreshToken) {
      await this._jwtService.revokeRefreshToken(refreshToken, "employee");
    }

    res
      .clearCookie(COOKIE_NAMES.EMPLOYEE_REFRESH)
      .status(statusCode.OK)
      .json({ message: AuthMessage.LoggedOutSuccessfully });
  } catch (error) {
    next(error);
  }
}

public async forgotPassword(req:Request,res:Response,next:NextFunction): Promise<void> {
  try {
    const {email, companyId} = req.body;

    if (!email || !companyId) {
      return next(errorCreator(ValidationMessage.EmailPasswordRequired, statusCode.BAD_REQUEST));
    }

    await this._employeeAuthService.forgotPassword(email, companyId);
    res.status(statusCode.OK).json({ message: AuthMessage.ForgetPasswordOtpSent });
  } catch (error) {
    next(error);
  }
}

public async resetPassword(req:Request,res:Response,next:NextFunction): Promise<void> {
  try {
    const {email, companyId, newPassword} = req.body;

    if (!email || !companyId || !newPassword) {
      return next(errorCreator(ValidationMessage.EmailPasswordRequired, statusCode.BAD_REQUEST));
    }

    await this._employeeAuthService.resetPassword(email, companyId, newPassword);
    res.status(statusCode.OK).json({ message: AuthMessage.PasswordReset });
  } catch (error) {
    next(error);
  }
}

public async updateAvatar(req:Request,res:Response,next:NextFunction): Promise<void> {
  try {
    const employeeId = req.auth?.userId;
    const { characterTexture } = req.body;

    if (!employeeId) {
      return next(errorCreator(AuthMessage.InvalidAccessToken, statusCode.UNAUTHORIZED));
    }

    if (!characterTexture) {
      return next(errorCreator('Character texture is required', statusCode.BAD_REQUEST));
    }

    const employee = await this._employeeAuthService.updateAvatar(employeeId, characterTexture);
    res.status(statusCode.OK).json({ 
      message: 'Avatar updated successfully',
      data: { characterTexture: employee?.characterTexture }
    });
  } catch (error) {
    next(error);
  }
}

public async getProfile(req:Request,res:Response,next:NextFunction): Promise<void> {
  try {
    const employeeId = req.auth?.userId;

    if (!employeeId) {
      return next(errorCreator(AuthMessage.InvalidAccessToken, statusCode.UNAUTHORIZED));
    }

    const employee = await this._employeeAuthService.getProfile(employeeId);
    if (!employee) {
      return next(errorCreator('Employee not found', statusCode.NOT_FOUND));
    }

    res.status(statusCode.OK).json({ 
      message: 'Profile retrieved successfully',
      data: employee
    });
  } catch (error) {
    next(error);
  }
}

public async changePassword(req:Request,res:Response,next:NextFunction): Promise<void> {
  try {
    const employeeId = req.auth?.userId;
    const { currentPassword, newPassword } = req.body;

    if (!employeeId) {
      return next(errorCreator(AuthMessage.InvalidAccessToken, statusCode.UNAUTHORIZED));
    }

    if (!currentPassword || !newPassword) {
      return next(errorCreator('Current password and new password are required', statusCode.BAD_REQUEST));
    }

    await this._employeeAuthService.changePassword(employeeId, currentPassword, newPassword);
    res.status(statusCode.OK).json({ 
      message: 'Password changed successfully'
    });
  } catch (error) {
    next(error);
  }
}

public async updateProfile(req:Request,res:Response,next:NextFunction): Promise<void> {
  try {
    const employeeId = req.auth?.userId;
    const { address } = req.body;

    if (!employeeId) {
      return next(errorCreator(AuthMessage.InvalidAccessToken, statusCode.UNAUTHORIZED));
    }

    if (address === undefined) {
      return next(errorCreator('Address is required', statusCode.BAD_REQUEST));
    }

    const updatedEmployee = await this._employeeAuthService.updateProfile(employeeId, { address });
    if (!updatedEmployee) {
      return next(errorCreator('Employee not found', statusCode.NOT_FOUND));
    }

    res.status(statusCode.OK).json({ 
      message: 'Profile updated successfully',
      data: updatedEmployee
    });
  } catch (error) {
    next(error);
  }
}

}
export default EmployeeAuthController


