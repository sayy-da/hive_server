// models
import companyModel from "./models/company.model";
import employeeModel from "./models/employee.model";
import { RefreshTokenModel } from "./models/refreshToken.model";

// repositories
import EmployeeRepository from "./repositories/employee.repository";
import CompanyRepository from "./repositories/company.repository";
import RefreshTokenRepository from "./repositories/refreshToken.repository";
import OTPRepository from "./repositories/otp.repository";

// services
import EmployeeAuthService from "./services/employeeAuth.service";
import CompanyAuthService from "./services/companyAuth.service";
import OTPService from "./services/otp.service";
import JWTService from "./services/jwt.service";
import AdminAuthService from "./services/admin/auth.service";
import CompanyService from "./services/company.service";
import ChatService from "./services/chat.service";

// controllers
import CompanyController from "./controllers/company.controller";
import CompanyAuthController from "./controllers/companyAuth.Controller";
import OTPController from "./controllers/OTP.controller";
import EmployeeAuthController from "./controllers/employeeAuth.controller";
import { AdminAuthController } from "./controllers/Admin/adminauth.controller";
import ChatController from "./controllers/chat.controller";

// repositories
import chatRepository from "./repositories/chat.repository";

// repositories
const refreshTokenRepository = new RefreshTokenRepository(RefreshTokenModel);
const companyRepository = new CompanyRepository(companyModel);
const employeeRepository = new EmployeeRepository(employeeModel);
const otpRepository = new OTPRepository();

// services
export const otpService = new OTPService(otpRepository);
export const companyService = new CompanyService(employeeRepository, companyRepository);
export const companyAuthService = new CompanyAuthService(companyRepository, otpService);
export const jwtService = new JWTService(refreshTokenRepository);
export const employeeAuthService =
  new EmployeeAuthService(employeeRepository, companyService, otpService, jwtService);
export const adminAuthService = new AdminAuthService();
export const chatService = new ChatService(chatRepository);

// controllers
export const otpController = new OTPController(otpService);
export const companyAuthController =
  new CompanyAuthController(companyService, companyAuthService, jwtService);
export const companyController = new CompanyController(companyService);
export const employeeAuthController =
  new EmployeeAuthController(employeeAuthService, jwtService);
export const adminAuthController =
  new AdminAuthController(adminAuthService, jwtService);
export const chatController = new ChatController(chatService);

export { employeeRepository };
