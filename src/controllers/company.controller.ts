
import { Request, Response, NextFunction } from "express";

import binder from "../utils/binder";
import ICompanyService from "../interface/services/ICompany.service";
import { CompanyMessage, EmployeeMessage } from "../constants/responseMessage";
import { statusCode } from "../constants/http";
import errorCreator from "../utils/customError";
export class CompanyController {
    constructor(private readonly _companyService: ICompanyService) { binder(this) }

    public async getCompanyById(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const companyId = req.companyId;
            
            if (!companyId) {
                return next(
                    errorCreator(CompanyMessage.CompanyIdRequired, statusCode.BAD_REQUEST)
                );
            }
            
            console.log(companyId)
            const company = await this._companyService.getCompanyById(companyId);
            console.log(company)
            res.json(company);
        } catch (error) {
            next(error)
        }
    }


     async getEmployeesRequested(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.companyId;

      if (!companyId) {
        return res.status(400).json({ message: "companyId is required" });
      }

      const employees = await this._companyService.getEmployeesRequested(companyId);
      console.log(employees)
      res.json(employees)
    } catch (err) {
      next(err);
    }
  }

  async getApprovedEmployees(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.companyId;

      if (!companyId) {
        return res.status(statusCode.BAD_REQUEST).json({ message: CompanyMessage.CompanyIdRequired });
      }

      const employees = await this._companyService.getApprovedEmployees(companyId);
      res.json(employees);
    } catch (err) {
      next(err);
    }
  }

  async getAllEmployees(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.companyId;
      console.log

      if (!companyId) {
        return res.status(statusCode.BAD_REQUEST).json({ message: CompanyMessage.CompanyIdRequired });
      }

      const employees = await this._companyService.getAllEmployees(companyId);
      res.json(employees);
    } catch (err) {
      next(err);
    }
  }

  async acceptEmployee(req: Request, res: Response, next: NextFunction) {
    try {
      const {email} = req.body
      console.log(email,"controller")
      await this._companyService.acceptEmployee(email);
      return res.status(statusCode.OK).json({ message: CompanyMessage.EmployeeAccepted });
    } catch (err) {
      next(err);
    }
  }

  async getAllCompanies(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const companies = await this._companyService.getAllCompanies();
      res.json(companies);
    } catch (error) {
      next(error);
    }
  }

  async updateCompany(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const companyId = req.companyId; // Use authenticated company ID from token
      const companyData = req.body;

      if (!companyId) {
        res.status(statusCode.BAD_REQUEST).json({ error: CompanyMessage.CompanyIdRequired });
        return;
      }

      const updatedCompany = await this._companyService.updateCompany(companyId, companyData);
      
      if (!updatedCompany) {
        res.status(statusCode.NOT_FOUND).json({ error: CompanyMessage.CompanyNotFound });
        return;
      }

      res.json({ message: CompanyMessage.CompanyUpdatedSuccessfully, company: updatedCompany });
    } catch (error) {
      next(error);
    }
  }

  async updateCompanyByAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId } = req.params; // Get companyId from URL params for admin
      const companyData = req.body;

      if (!companyId) {
        res.status(statusCode.BAD_REQUEST).json({ error: CompanyMessage.CompanyIdRequired });
        return;
      }

      const updatedCompany = await this._companyService.updateCompany(companyId, companyData);
      
      if (!updatedCompany) {
        res.status(statusCode.NOT_FOUND).json({ error: CompanyMessage.CompanyNotFound });
        return;
      }

      res.json({ message: CompanyMessage.CompanyUpdatedSuccessfully, company: updatedCompany });
    } catch (error) {
      next(error);
    }
  }

  async toggleEmployeeStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { employeeId } = req.params;

      if (!employeeId) {
        res.status(statusCode.BAD_REQUEST).json({ error: EmployeeMessage.EmployeeIdRequired });
        return;
      }

      const updatedEmployee = await this._companyService.toggleEmployeeStatus(employeeId);
      
      if (!updatedEmployee) {
        res.status(statusCode.NOT_FOUND).json({ error: EmployeeMessage.EmployeeNotFound });
        return;
      }

      const isActive = updatedEmployee.status === "active";
      res.json({ message: isActive ? CompanyMessage.EmployeeActivated : CompanyMessage.EmployeeDeactivated, employee: updatedEmployee });
    } catch (error) {
      next(error);
    }
  }

  async updateEmployee(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { employeeId } = req.params;
      const employeeData = req.body;
      const companyId = req.companyId; // Get company ID from token

      if (!employeeId) {
        res.status(statusCode.BAD_REQUEST).json({ error: EmployeeMessage.EmployeeIdRequired });
        return;
      }

      // Validate that only allowed fields are updated
      const allowedFields = ['name', 'position', 'role'];
      const updateData: Partial<any> = {};
      
      for (const field of allowedFields) {
        if (employeeData[field] !== undefined) {
          updateData[field] = employeeData[field];
        }
      }

      // Validate role if provided
      if (updateData.role && !['admin', 'user'].includes(updateData.role)) {
        res.status(statusCode.BAD_REQUEST).json({ error: 'Invalid role. Must be "admin" or "user"' });
        return;
      }

      const updatedEmployee = await this._companyService.updateEmployee(employeeId, updateData);
      
      if (!updatedEmployee) {
        res.status(statusCode.NOT_FOUND).json({ error: EmployeeMessage.EmployeeNotFound });
        return;
      }

      // Verify the employee belongs to the company
      if (updatedEmployee.companyId.toString() !== companyId) {
        res.status(statusCode.FORBIDDEN).json({ error: 'You do not have permission to update this employee' });
        return;
      }

      res.json({ message: CompanyMessage.EmployeeUpdatedSuccessfully, employee: updatedEmployee });
    } catch (error) {
      next(error);
    }
  }

}
export default CompanyController