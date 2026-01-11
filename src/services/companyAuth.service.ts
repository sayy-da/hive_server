import { ICompanyRepository } from "../interface/repositories/ICompany.repository";
import { ICompanyAuthService, IOTPRegisterSchema, IOTPResetPasswordSchema } from "../interface/services/ICompanyAuth.service";
import { ICompany } from "../models/company.model";
import errorCreator from "../utils/customError";
import { statusCode } from "../constants/http";
import { comparePassword, hashPassword } from "../utils/Password";
import { sendMail } from "../utils/mailer";
import { IOTPService } from "../interface/services/IOTP.service";
import { AuthMessage, UserMessage } from '../constants/responseMessage'
import { OAuth2Client } from "google-auth-library";
import { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, APP_ORIGIN, PORT, BACKEND_URL } from "../constants/env";


class CompanyAuthService implements ICompanyAuthService {
    constructor(
        private _companyRepository: ICompanyRepository,
        private _OTPService: IOTPService
    ) { }

    public async register(email: string): Promise<void> {
        const companyExist = await this._companyRepository.getCompanyByEmail(email)

        if (companyExist) {
            return errorCreator(AuthMessage.EmailExists, statusCode.CONFLICT)
        }

        const OTP = await this._OTPService.generateAndStoreOTP(email, {
            email
        })

        await sendMail(email, "Verify your email", `Your OTP: ${OTP}`)
    }


    public async completeRegister(email: string, name: string, count: number, address: string, password: string): Promise<void> {
        const storedData = await this._OTPService.getVerifiedOTPData(email)
        if (!storedData) {
            return errorCreator(AuthMessage.OtpNotVerified, statusCode.UNAUTHORIZED)
        }
       


        const hashedPassword = hashPassword(password);

        await this._companyRepository.create({
            name,
            email,
            count,
            address,
            password: hashedPassword,
            isEmailVerified: true,
        })

        await this._OTPService.deleteOTP(email)
    }

    public async login(email: string, password: string): Promise<ICompany | void> {
        const company = await this._companyRepository.getCompanyByEmail(email)

        if (!company) {
            return errorCreator(UserMessage.UserNotFound, statusCode.NOT_FOUND)
        }

        if (!company.isEmailVerified) {
            return errorCreator(AuthMessage.OtpNotVerified, statusCode.UNAUTHORIZED)
        }

        if (company.status === "inactive") {
            return errorCreator(AuthMessage.AccountInactive, statusCode.FORBIDDEN)
        }

        if (!company.password) {
            return errorCreator(AuthMessage.InvalidCredentials, statusCode.UNAUTHORIZED)
        }

        const isPasswordValid = comparePassword(password, company.password)

        if (!isPasswordValid) {
            return errorCreator(AuthMessage.InvalidCredentials, statusCode.UNAUTHORIZED)
        }
        return company
    }

    public async forgotPassword(email: string): Promise<void> {
        const company = await this._companyRepository.getCompanyByEmail(email);

        if (!company) {
            throw errorCreator(UserMessage.UserNotFound, statusCode.NOT_FOUND);
        }

        if (!company.isEmailVerified) {
            throw errorCreator(AuthMessage.OtpNotVerified, statusCode.UNAUTHORIZED);
        }

        if (company.status === "inactive") {
            throw errorCreator(AuthMessage.AccountInactive, statusCode.FORBIDDEN);
        }

        // Generate and send OTP for password reset
        const OTP = await this._OTPService.generateAndStoreOTP(email, {
            email,
            type: 'password_reset'
        });

        await sendMail(email, "Reset Your Password", `Your OTP for password reset: ${OTP}`);
    }

    public async resetPassword(email: string, newPassword: string): Promise<void> {
        // Verify OTP was verified
        const storedData = await this._OTPService.getVerifiedOTPData(email);
        
        if (!storedData || storedData.type !== 'password_reset') {
            throw errorCreator(AuthMessage.OtpNotVerified, statusCode.UNAUTHORIZED);
        }

        const company = await this._companyRepository.getCompanyByEmail(email);
        
        if (!company) {
            throw errorCreator(UserMessage.UserNotFound, statusCode.NOT_FOUND);
        }

        if (newPassword.length < 6) {
            throw errorCreator(AuthMessage.PasswordMinLength, statusCode.BAD_REQUEST);
        }

        // Update password
        const hashedPassword = hashPassword(newPassword);
        const companyId = (company._id as any).toString();
        await this._companyRepository.updateCompany(companyId, {
            password: hashedPassword
        });

        // Delete OTP after successful password reset
        await this._OTPService.deleteOTP(email);
    }

    public async changePassword(companyId: string, currentPassword: string, newPassword: string): Promise<void> {
        // Get company with password
        const company = await this._companyRepository.getCompanyWithPassword(companyId);
        
        if (!company) {
            throw errorCreator(UserMessage.UserNotFound, statusCode.NOT_FOUND);
        }

        if (!company.password) {
            throw errorCreator(AuthMessage.PasswordNotSet, statusCode.UNAUTHORIZED);
        }

        // Verify current password
        const isPasswordValid = comparePassword(currentPassword, company.password);
        if (!isPasswordValid) {
            throw errorCreator('Current password is incorrect', statusCode.UNAUTHORIZED);
        }

        // Validate new password
        if (newPassword.length < 6) {
            throw errorCreator(AuthMessage.PasswordMinLength, statusCode.BAD_REQUEST);
        }

        // Check if new password is different from current
        if (comparePassword(newPassword, company.password)) {
            throw errorCreator('New password must be different from current password', statusCode.BAD_REQUEST);
        }

        // Update password
        const hashedPassword = hashPassword(newPassword);
        await this._companyRepository.updateCompany(companyId, {
            password: hashedPassword
        });
    }

   
    public getGoogleAuthUrl(): string {
        if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || GOOGLE_CLIENT_ID === "" || GOOGLE_CLIENT_SECRET === "") {
            throw errorCreator(AuthMessage.GoogleOAuthNotConfigured, statusCode.INTERNAL_SERVER_ERROR);
        }

       
        const oauth2Client = new OAuth2Client(
            GOOGLE_CLIENT_ID,
            GOOGLE_CLIENT_SECRET,
            `${BACKEND_URL}/api/auth/company/google/callback`
        );

        const scopes = [
            'https://www.googleapis.com/auth/userinfo.email',
            'https://www.googleapis.com/auth/userinfo.profile'
        ];

        const url = oauth2Client.generateAuthUrl({
            access_type: 'offline',
            scope: scopes,
            prompt: 'consent'
        });

        return url;
    }

  
    public async handleGoogleCallback(code: string): Promise<ICompany> {
        if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || GOOGLE_CLIENT_ID === "" || GOOGLE_CLIENT_SECRET === "") {
            throw errorCreator(AuthMessage.GoogleOAuthNotConfigured, statusCode.INTERNAL_SERVER_ERROR);
        }

       
        const oauth2Client = new OAuth2Client(
            GOOGLE_CLIENT_ID,
            GOOGLE_CLIENT_SECRET,
            `${BACKEND_URL}/api/auth/company/google/callback`
        );

      
        const { tokens } = await oauth2Client.getToken(code);
        oauth2Client.setCredentials(tokens);

    
        const ticket = await oauth2Client.verifyIdToken({
            idToken: tokens.id_token!,
            audience: GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();
        if (!payload || !payload.email) {
            throw errorCreator(AuthMessage.FailedToGetGoogleUserInfo, statusCode.BAD_REQUEST);
        }

        const { sub: googleId, email, name, picture } = payload;

        let company = await this._companyRepository.getCompanyByGoogleId(googleId);

        if (company) {
           
            if (company.status === "inactive") {
                throw errorCreator(AuthMessage.AccountInactive, statusCode.FORBIDDEN);
            }
            return company;
        }

        
        company = await this._companyRepository.getCompanyByEmail(email);

        if (company) {
           
            if (company.status === "inactive") {
                throw errorCreator(AuthMessage.AccountInactive, statusCode.FORBIDDEN);
            }
            
            
            company.googleId = googleId;
            if (picture) company.logo = picture;
            await company.save();
            return company;
        }

      
        const newCompany = await this._companyRepository.create({
            name: name || email.split('@')[0],
            email,
            logo: picture || '',
            count: 0,
            address: '',
            googleId,
            isEmailVerified: true,
            status: 'active'
        });

        
        (newCompany as any).isNewUser = true;
        return newCompany;
    }

   

}

export default CompanyAuthService