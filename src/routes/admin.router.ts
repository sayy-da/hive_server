import { Router } from "express";
const router = Router()

import { adminAuthController } from "../dependencyInjector";
import { accessTokenValidator } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/role.middleware";
import { companyController } from "../dependencyInjector";


router.get("/companies", accessTokenValidator, requireRole("admin"), companyController.getAllCompanies);

// Admin can update any company by ID
router.patch("/company/:companyId", accessTokenValidator, requireRole("admin"), companyController.updateCompanyByAdmin);

router.post("/logout", accessTokenValidator, requireRole("admin"), adminAuthController.logout);


export default router
