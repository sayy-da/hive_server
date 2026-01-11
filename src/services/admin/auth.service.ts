import { IAuthService } from "../../interface/services/admin/auth.service";
import errorCreator from "../../utils/customError";
import { statusCode } from "../../constants/http";
import { AuthMessage, AdminMessage } from "../../constants/responseMessage";
import { MAIN_ADMIN_EMAIL, MAIN_ADMIN_PASSWORD } from "../../constants/env";
import { Types } from "mongoose";

// Fixed ObjectId for admin (using a consistent ID: "000000000000000000000001")
const ADMIN_ID = "000000000000000000000001";

class authService implements IAuthService {
    public async login(email: string, password: string): Promise<{ _id: string; email: string; role: string }> {
        
        if (!MAIN_ADMIN_EMAIL || !MAIN_ADMIN_PASSWORD) {
            throw errorCreator(AdminMessage.AdminCredentialsNotConfigured, statusCode.INTERNAL_SERVER_ERROR);
        }

       
        if (email === MAIN_ADMIN_EMAIL && password === MAIN_ADMIN_PASSWORD) {
            return {
                _id: ADMIN_ID, // Use fixed ObjectId for admin
                email: MAIN_ADMIN_EMAIL,
                role: 'admin' // Admin role
            };
        } else {
            throw errorCreator(AuthMessage.InvalidCredentials || "Invalid credentials", statusCode.UNAUTHORIZED);
        }
    }
}

export default authService 