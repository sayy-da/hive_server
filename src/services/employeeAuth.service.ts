
import { statusCode } from "../constants/http";
import { AuthMessage, CompanyMessage, EmployeeMessage, ValidationMessage } from "../constants/responseMessage";
import { IEmployeeRepository } from "../interface/repositories/IEmployee.repository";
import { IEmployeeAuthService } from "../interface/services/IEmployeeAuth.service";
import { IOTPService } from "../interface/services/IOTP.service";
import { IEmployee } from "../models/employee.model";
import { generateAccessToken } from "../utils/JWT";
import { IJWTServices } from "../interface/services/IJWT.service";
import errorCreator from "../utils/customError";
import { sendMail } from "../utils/mailer";
import CompanyService from "./company.service";
import { generateInviteToken, generateInviteTokenExpiry, hashInviteToken } from "../utils/inviteToken";
import { hashPassword, comparePassword } from "../utils/Password";
import { APP_ORIGIN } from "../constants/env";






class EmployeeAuthService implements IEmployeeAuthService{
    constructor(
        private _employeeRepository:IEmployeeRepository,
        private _companyService: CompanyService,
        private _OTPService:IOTPService,
        private _jwtService: IJWTServices
    ){}

  
    public async createEmployeeProfile(name: string, email: string, position: string, companyId: string, role: "admin" | "user" = "user"): Promise<void> {
        
        const company = await this._companyService.getCompanyById(companyId);
        if (!company) {
            throw errorCreator(CompanyMessage.CompanyNotFound, statusCode.NOT_FOUND);
        }

     
        const existingEmployee = await this._employeeRepository.getEmployeeByEmail(email);
        if (existingEmployee) {
            if (existingEmployee.companyId.toString() !== companyId) {
                throw errorCreator(AuthMessage.EmailRegisteredDifferentCompany, statusCode.CONFLICT);
            }
            throw errorCreator(EmployeeMessage.EmployeeWithEmailExists, statusCode.CONFLICT);
        }

    
        const inviteToken = generateInviteToken(); // Raw token for URL
        const inviteTokenHash = hashInviteToken(inviteToken); // Hashed for DB storage
        const inviteTokenExpiry = generateInviteTokenExpiry(7);

      
        await this._employeeRepository.create({
            name,
            email,
            position,
            companyId,
            role,
            status: "pending" as IEmployee["status"],
            inviteTokenHash, // Store hashed version
            inviteTokenExpiry,
            isEmailVerified: false
        });

        const setupPasswordLink = `${APP_ORIGIN}/employee/setup-password?token=${inviteToken}`;
        const emailSubject = `You're Invited to Join ${company.name || "HIVE"}`;
        const companyName = company.name || "HIVE";
        
        // Professional invitation email with button (without login link)
        const emailText = `Hello ${name},\n\nThis is an invitation email from ${companyName}.\n\nYou have been invited to join ${companyName} as ${position}.\n\nTo accept this invitation and get started, please click the button below to set your password and complete your registration.\n\n[ACCEPT_INVITATION_BUTTON:${setupPasswordLink}]\n\nNote: This invitation link will expire in 7 days.\n\nIf you did not expect this invitation, please ignore this email.\n\nBest regards,\n${companyName} Team`;

        await sendMail(email, emailSubject, emailText);
    }

    
    public async verifyInviteAndSetPassword(token: string, password: string): Promise<{ companyId: string; email: string; accessToken: string; refreshToken: string }> {
        if (!token || !password) {
            throw errorCreator(AuthMessage.TokenAndPasswordRequired, statusCode.BAD_REQUEST);
        }

        if (password.length < 6) {
            throw errorCreator(AuthMessage.PasswordMinLength, statusCode.BAD_REQUEST);
        }

        const employee = await this._employeeRepository.getEmployeeByInviteToken(token);
        
        if (!employee) {
            throw errorCreator(AuthMessage.InvalidOrExpiredInviteToken, statusCode.UNAUTHORIZED);
        }

        
        if (employee.inviteTokenExpiry && new Date() > employee.inviteTokenExpiry) {
            throw errorCreator(AuthMessage.InviteTokenExpired, statusCode.UNAUTHORIZED);
        }

        
        const hashedPassword = hashPassword(password);
        const employeeIdFromDoc = (employee._id as any).toString();
        await this._employeeRepository.updateEmployee(employeeIdFromDoc, {
            password: hashedPassword,
            status: "active", // Changed from "approved" to "active"
            isEmailVerified: true,
            inviteTokenHash: undefined, // Clear hashed token
            inviteTokenExpiry: undefined
        });

        // Create tokens for auto-login after password setup
        const employeeObj = employee.toObject ? employee.toObject() : employee;
        const employeeIdForTokens = employeeObj._id.toString();
        
        const { accessToken, refreshToken } = await this._jwtService.createTokens(
            employeeIdForTokens,
            "employee",
            {
                companyId: employeeObj.companyId.toString(),
                employeeRole: employeeObj.role,
                email: employeeObj.email,
                status: employeeObj.status,
                isEmailVerified: employeeObj.isEmailVerified,
            }
        );

        // Send welcome email with login link after password setup
        await this.sendWelcomeEmail(employee.email, employee.name, employee.companyId.toString());

        return {
            companyId: employee.companyId.toString(),
            email: employee.email,
            accessToken,
            refreshToken
        };
    }

    private async sendWelcomeEmail(email: string, name: string, companyId: string): Promise<void> {
        const company = await this._companyService.getCompanyById(companyId);
        if (!company) {
            // If company not found, skip sending welcome email
            return;
        }

        const loginLink = `${APP_ORIGIN}/employee/login?companyid=${companyId}`;
        const emailSubject = `Welcome to ${company.name || "HIVE"}!`;
        const companyName = company.name || "HIVE";
        
        // Professional welcome email with login button
        const emailText = `Hello ${name},\n\nWelcome to ${companyName}!\n\nYour account has been successfully created and your password has been set.\n\nYou can now access your workspace by clicking the button below to log in.\n\n[LOGIN_BUTTON:${loginLink}]\n\nIf you have any questions or need assistance, please don't hesitate to contact us.\n\nWe're excited to have you on board!\n\nBest regards,\n${companyName} Team`;

        await sendMail(email, emailSubject, emailText);
    }

  
    public async login(email: string, companyId: string, password: string): Promise<{ accessToken: string; refreshToken: string }> {
        const employee = await this._employeeRepository.getEmployeeByEmail(email);
        
        if (!employee) {
            throw errorCreator(AuthMessage.UserNotFound, statusCode.NOT_FOUND);
        }

        if (employee.companyId.toString() !== companyId) {
            throw errorCreator(AuthMessage.EmailNotAssociatedWithCompany, statusCode.FORBIDDEN);
        }

        // Status checks
        if (employee.status === "inactive") {
            throw errorCreator(AuthMessage.UserBlocked || "You are blocked by the company", statusCode.FORBIDDEN);
        }
        if (employee.status !== "active") {
            // pending or any other non-active status
            throw errorCreator(AuthMessage.AccountNotApproved || AuthMessage.AccountInactive, statusCode.FORBIDDEN);
        }

        if (!employee.isEmailVerified) {
            throw errorCreator(AuthMessage.EmailNotVerified, statusCode.UNAUTHORIZED);
        }

       
        const employeeIdFromDoc = (employee._id as any).toString();
        const employeeWithPassword = await this._employeeRepository.getEmployeeWithPassword(employeeIdFromDoc);
        
        if (!employeeWithPassword || !employeeWithPassword.password) {
            throw errorCreator(AuthMessage.PasswordNotSet, statusCode.UNAUTHORIZED);
        }

        const isPasswordValid = comparePassword(password, employeeWithPassword.password);
        if (!isPasswordValid) {
            throw errorCreator(AuthMessage.InvalidCredentials, statusCode.UNAUTHORIZED);
        }

        const employeeObj = employee.toObject ? employee.toObject() : employee;
        const employeeIdForTokens = employeeObj._id.toString();
        
        // Update employee status to "active" on login
        await this._employeeRepository.updateEmployee(employeeIdForTokens, {
            status: "active"
        });
        
        // Create both access and refresh tokens with rotation support
        const { accessToken, refreshToken } = await this._jwtService.createTokens(
            employeeIdForTokens,
            "employee",
            {
            companyId: employeeObj.companyId.toString(),
                employeeRole: employeeObj.role, // "admin" | "user"
            email: employeeObj.email,
            status: "active", // Status is now always "active" after login
            isEmailVerified: employeeObj.isEmailVerified,
            }
        );

        // Return both tokens (refresh token will be set as cookie in controller)
        return { accessToken, refreshToken };
    }

    public async forgotPassword(email: string, companyId: string): Promise<void> {
        const employee = await this._employeeRepository.getEmployeeByEmail(email);

        if (!employee) {
            throw errorCreator(AuthMessage.UserNotFound, statusCode.NOT_FOUND);
        }

        if (employee.companyId.toString() !== companyId) {
            throw errorCreator(AuthMessage.EmailNotAssociatedWithCompany, statusCode.FORBIDDEN);
        }

        // Allow password reset for employees with "active" status
        if (employee.status !== "active") {
            throw errorCreator(AuthMessage.AccountInactive, statusCode.UNAUTHORIZED);
        }

        if (!employee.isEmailVerified) {
            throw errorCreator(AuthMessage.EmailNotVerified, statusCode.UNAUTHORIZED);
        }

        // Check if password is set
        const employeeId = (employee._id as any).toString();
        const employeeWithPassword = await this._employeeRepository.getEmployeeWithPassword(employeeId);
        
        if (!employeeWithPassword || !employeeWithPassword.password) {
            throw errorCreator(AuthMessage.PasswordNotSet, statusCode.UNAUTHORIZED);
        }

        // Generate and send OTP for password reset
        const OTP = await this._OTPService.generateAndStoreOTP(email, {
            email,
            companyId,
            type: 'password_reset'
        });

        await sendMail(email, "Reset Your Password", `Your OTP for password reset: ${OTP}`);
    }

    public async updateAvatar(employeeId: string, characterTexture: string): Promise<IEmployee | null> {
        const validTextures = ['adam', 'ash', 'lucy', 'nancy']
        if (!validTextures.includes(characterTexture)) {
            throw errorCreator('Invalid character texture', statusCode.BAD_REQUEST)
        }
        return await this._employeeRepository.updateEmployee(employeeId, { characterTexture })
    }

    public async getProfile(employeeId: string): Promise<IEmployee | null> {
        return await this._employeeRepository.getEmployeeProfileDetails(employeeId)
    }

    public async updateProfile(employeeId: string, data: Partial<IEmployee>): Promise<IEmployee | null> {
        // Only allow updating address field
        const updateData: Partial<IEmployee> = {};
        
        if (data.address !== undefined) {
            updateData.address = data.address;
        }

        if (Object.keys(updateData).length === 0) {
            throw errorCreator('Address is required to update', statusCode.BAD_REQUEST);
        }

        return await this._employeeRepository.updateEmployee(employeeId, updateData);
    }

    public async changePassword(employeeId: string, currentPassword: string, newPassword: string): Promise<void> {
        // Get employee with password
        const employee = await this._employeeRepository.getEmployeeWithPassword(employeeId);
        
        if (!employee) {
            throw errorCreator(AuthMessage.UserNotFound, statusCode.NOT_FOUND);
        }

        if (!employee.password) {
            throw errorCreator(AuthMessage.PasswordNotSet, statusCode.UNAUTHORIZED);
        }

        // Verify current password
        const isPasswordValid = comparePassword(currentPassword, employee.password);
        if (!isPasswordValid) {
            throw errorCreator('Current password is incorrect', statusCode.UNAUTHORIZED);
        }

        // Validate new password
        if (newPassword.length < 6) {
            throw errorCreator(AuthMessage.PasswordMinLength, statusCode.BAD_REQUEST);
        }

        // Update password
        const hashedPassword = hashPassword(newPassword);
        await this._employeeRepository.updateEmployee(employeeId, {
            password: hashedPassword
        });
    }

    public async resetPassword(email: string, companyId: string, newPassword: string): Promise<void> {
        // Verify OTP was verified
        const storedData = await this._OTPService.getVerifiedOTPData(email);
        
        if (!storedData || storedData.type !== 'password_reset') {
            throw errorCreator(AuthMessage.OtpNotVerified, statusCode.UNAUTHORIZED);
        }

        if (storedData.companyId && storedData.companyId !== companyId) {
            throw errorCreator(AuthMessage.EmailNotAssociatedWithCompany, statusCode.FORBIDDEN);
        }

        const employee = await this._employeeRepository.getEmployeeByEmail(email);
        
        if (!employee) {
            throw errorCreator(AuthMessage.UserNotFound, statusCode.NOT_FOUND);
        }

        if (employee.companyId.toString() !== companyId) {
            throw errorCreator(AuthMessage.EmailNotAssociatedWithCompany, statusCode.FORBIDDEN);
        }

        if (newPassword.length < 6) {
            throw errorCreator(AuthMessage.PasswordMinLength, statusCode.BAD_REQUEST);
        }

        // Update password
        const hashedPassword = hashPassword(newPassword);
        const employeeId = (employee._id as any).toString();
        await this._employeeRepository.updateEmployee(employeeId, {
            password: hashedPassword
        });

        // Delete OTP after successful password reset
        await this._OTPService.deleteOTP(email);
    }
}

export default EmployeeAuthService