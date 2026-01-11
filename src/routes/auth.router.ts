import { Router } from "express";
const router = Router()

import { companyAuthController, employeeAuthController, adminAuthController, otpController } from "../dependencyInjector";
import { refreshTokenValidator } from "../middleware/auth.middleware";

// ==================== COMPANY AUTHENTICATION ROUTES (PUBLIC) ====================
// Registration
router.post("/company/register", companyAuthController.register);
router.post("/company/register/complete", companyAuthController.completeRegister);

// Login
router.post("/company/login", companyAuthController.login);

// Password Reset
router.post("/company/forgot-password", companyAuthController.forgotPassword);
router.post("/company/reset-password", companyAuthController.resetPassword);

// Google OAuth
router.get("/company/google", companyAuthController.googleAuth);
router.get("/company/google/callback", companyAuthController.googleCallback);

// OTP (for company)
router.post("/company/verifyOTP", otpController.verifyOTP);
router.get("/company/resendOTP/:email", otpController.resend);

// Token Refresh (uses refresh token validator - not access token)
router.get("/company/refresh", refreshTokenValidator, companyAuthController.refresh);// look this  

router.post("/employee/login", employeeAuthController.login);

// Password Reset
router.post("/employee/forgot-password", employeeAuthController.forgotPassword);
router.post("/employee/reset-password", employeeAuthController.resetPassword);

// Password Setup (for invited employees)
router.post("/employee/setup-password", employeeAuthController.verifyInviteAndSetPassword);

// Token Refresh (uses refresh token validator - not access token)
router.get("/employee/refresh", refreshTokenValidator, employeeAuthController.refresh);

router.post("/admin/login", adminAuthController.login);

// Token Refresh (uses refresh token validator - not access token)
router.get("/admin/refresh", refreshTokenValidator, adminAuthController.refresh);

export default router
