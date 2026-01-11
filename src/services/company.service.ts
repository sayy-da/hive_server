import { IEmployeeRepository } from "../interface/repositories/IEmployee.repository";
import ICompanyService from "../interface/services/ICompany.service";
import { IEmployee } from "../models/employee.model";
import { ICompany } from "../models/company.model";
import { ICompanyRepository } from "../interface/repositories/ICompany.repository";



export class CompanyService implements ICompanyService {
  constructor(private _employeeRepository: IEmployeeRepository,private _companyRepository:ICompanyRepository) {}
  public async getCompanyById(companyId: string): Promise<ICompany | null> {
         console.log(companyId,'k')
         return this._companyRepository.findById(companyId)
     }   

  async getEmployeesRequested(companyId: string): Promise<IEmployee[]> {
    return this._employeeRepository.getEmployeesRequested(companyId);
  }

  async getApprovedEmployees(companyId: string): Promise<IEmployee[]> {
    return this._employeeRepository.getApprovedEmployees(companyId);
  }

  async getAllEmployees(companyId: string): Promise<IEmployee[]> {
    return this._employeeRepository.getAllEmployees(companyId);
  }

    async acceptEmployee(email: string): Promise<void> {
  await this._employeeRepository.acceptEmployee(email);
}

  public async getAllCompanies(): Promise<ICompany[]> {
    return this._companyRepository.getAllCompanies();
  }

  public async updateCompany(companyId: string, companyData: Partial<ICompany>): Promise<ICompany | null> {
    return this._companyRepository.updateCompany(companyId, companyData);
  }

  public async toggleEmployeeStatus(employeeId: string): Promise<IEmployee | null> {
    // Get current employee to check their status
    const employee = await this._employeeRepository.findById(employeeId);
    if (!employee) {
      throw new Error("Employee not found");
    }
    
    // Toggle between "active" and "inactive" status
    // Preserve "pending" status - don't change it
    let newStatus: IEmployee["status"];

    if (employee.status === "pending") {
      // Keep pending employees as pending – they become active only via password setup flow
      newStatus = "pending";
    } else if (employee.status === "active") {
      newStatus = "inactive";
    } else {
      // For "inactive" or any legacy/unknown status, treat as inactive -> activate
      newStatus = "active";
    }
    
    return this._employeeRepository.updateEmployee(employeeId, { status: newStatus });
  }

  public async updateEmployee(employeeId: string, employeeData: Partial<IEmployee>): Promise<IEmployee | null> {
    return this._employeeRepository.updateEmployee(employeeId, employeeData);
  }
}

export default CompanyService