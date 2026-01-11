import { IEmployee } from "../../models/employee.model";
import { IOTPSchema } from "./IOTP.service";



export interface IOTPRegisterSchema extends IOTPSchema {
    name: string,
    password: string
}

export interface IEmployeeAuthService{


   

    createEmployeeProfile(name: string, email: string, position: string, companyId: string, role?: "admin" | "user"): Promise<void>

    verifyInviteAndSetPassword(token: string, password: string): Promise<{ companyId: string; email: string; accessToken: string; refreshToken: string }>

    login(email: string, companyId: string, password: string): Promise<{ accessToken: string; refreshToken: string }>

    forgotPassword(email: string, companyId: string): Promise<void>

    resetPassword(email: string, companyId: string, newPassword: string): Promise<void>

    changePassword(employeeId: string, currentPassword: string, newPassword: string): Promise<void>

    updateAvatar(employeeId: string, characterTexture: string): Promise<IEmployee | null>
    
    getProfile(employeeId: string): Promise<IEmployee | null>
    
    updateProfile(employeeId: string, data: Partial<IEmployee>): Promise<IEmployee | null>
    
}