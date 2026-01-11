
import { IEmployee } from "../../models/employee.model";
import { ICompany } from "../../models/company.model";

export interface ICompanyService {
    
  getCompanyById(companyId: string): Promise<ICompany | null>;

  getEmployeesRequested(companyId: string): Promise<IEmployee[]>;

  getApprovedEmployees(companyId: string): Promise<IEmployee[]>;

  getAllEmployees(companyId: string): Promise<IEmployee[]>;

  acceptEmployee(email: string): Promise<void>;

  getAllCompanies(): Promise<ICompany[]>;

  updateCompany(companyId: string, companyData: Partial<ICompany>): Promise<ICompany | null>;

  toggleEmployeeStatus(employeeId: string): Promise<IEmployee | null>;

  updateEmployee(employeeId: string, employeeData: Partial<IEmployee>): Promise<IEmployee | null>;
}


export default ICompanyService