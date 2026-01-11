import { Router } from "express";
const router = Router()

import companyRouter from './company.router'
import employeeRouter from './employe.router'
import adminRouter from './admin.router'
import authRouter from './auth.router'
import chatRouter from './chat.router'


router.use("/auth", authRouter)
router.use("/company", companyRouter)
router.use("/employe", employeeRouter)
router.use("/admin", adminRouter)
router.use("/chat", chatRouter)

export default router