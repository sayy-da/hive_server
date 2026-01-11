import { Router } from "express";

const router = Router()

import { companyController, companyAuthController } from "../dependencyInjector";
import { accessTokenValidator } from "../middleware/auth.middleware";
import { requireCompanyOrEmployeeAdmin } from "../middleware/role.middleware";

// ==================== PROTECTED ROUTES (ALL REQUIRE AUTHENTICATION) ====================
// Access: company users OR employee admins ONLY

// Company profile
router.get("/company", accessTokenValidator, requireCompanyOrEmployeeAdmin, companyController.getCompanyById);

// Logout
router.post("/logout", accessTokenValidator, requireCompanyOrEmployeeAdmin, companyAuthController.logout);

// Employee management
router.get("/requests", accessTokenValidator, requireCompanyOrEmployeeAdmin, companyController.getEmployeesRequested);
router.get("/employees", accessTokenValidator, requireCompanyOrEmployeeAdmin, companyController.getApprovedEmployees);
router.get("/employees/all", accessTokenValidator, requireCompanyOrEmployeeAdmin, companyController.getAllEmployees);
router.patch("/accept", accessTokenValidator, requireCompanyOrEmployeeAdmin, companyController.acceptEmployee);
router.patch("/employee/:employeeId/status", accessTokenValidator, requireCompanyOrEmployeeAdmin, companyController.toggleEmployeeStatus);
router.patch("/employee/:employeeId", accessTokenValidator, requireCompanyOrEmployeeAdmin, companyController.updateEmployee);

// Company update (uses authenticated company ID from token)
router.patch("/update", accessTokenValidator, requireCompanyOrEmployeeAdmin, companyController.updateCompany);

// Company change password
router.put("/change-password", accessTokenValidator, requireCompanyOrEmployeeAdmin, companyAuthController.changePassword);

export default router
