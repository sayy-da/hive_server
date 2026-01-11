import { ICompany } from "../../models/company.model";
import { IOTPSchema } from "./IOTP.service";

export interface IOTPRegisterSchema extends IOTPSchema {
    name: string,
    password: string
}

export interface IOTPResetPasswordSchema extends IOTPSchema {
    id: string
}


export interface ICompanyAuthService {
    register(email: string): Promise<void>;

    completeRegister(email: string ,name:string,count: number, address: string, password: string): Promise<void>;

    login(email: string, password: string): Promise<ICompany | void>;

    getGoogleAuthUrl(): string;

    handleGoogleCallback(code: string): Promise<ICompany>;

    forgotPassword(email: string): Promise<void>;

    resetPassword(email: string, newPassword: string): Promise<void>;

    changePassword(companyId: string, currentPassword: string, newPassword: string): Promise<void>;
}