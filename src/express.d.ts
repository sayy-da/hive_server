import { UserRole } from "./type/auth";

declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        role: UserRole;
        email?: string;
        companyId?: string;
        employeeRole?: "admin" | "user"; // Only for employees - their role within the company
      };
      companyId?: string; // Direct access to companyId for convenience
    }
  }
}

export {};
