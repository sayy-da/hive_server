import { Router } from "express";
import { employeeAuthController } from "../dependencyInjector";
import { accessTokenValidator, requireEmployeeAdmin } from "../middleware/auth.middleware";
import { requireRole, requireCompanyOrEmployeeAdmin } from "../middleware/role.middleware";

const router = Router()

// ==================== PROTECTED ROUTES (ALL REQUIRE AUTHENTICATION AND EMPLOYEE ROLE) ====================
// Access: all employees (both admin and user roles within company)

// Logout (requires employee role)
router.post("/logout", accessTokenValidator, requireRole("employee"), employeeAuthController.logout);
// Profile management (requires employee role)
router.get("/profile", accessTokenValidator, requireRole("employee"), employeeAuthController.getProfile);
router.put("/profile", accessTokenValidator, requireRole("employee"), employeeAuthController.updateProfile);
router.put("/avatar", accessTokenValidator, requireRole("employee"), employeeAuthController.updateAvatar);
router.put("/change-password", accessTokenValidator, requireRole("employee"), employeeAuthController.changePassword);

// Employee profile creation - allows company users or employee admins to create employee profiles
// Company users need this to invite employees
router.post("/create-profile", accessTokenValidator, requireCompanyOrEmployeeAdmin, employeeAuthController.createEmployeeProfile);

// Future: Add admin-only routes here using requireEmployeeAdmin
// Example: router.get("/admin/employees", accessTokenValidator, requireRole("employee"), requireEmployeeAdmin, ...)

export default router
