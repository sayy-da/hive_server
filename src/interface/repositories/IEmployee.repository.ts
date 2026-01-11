import { IEmployee } from "../../models/employee.model";
import BaseRepository from "../../repositories/base.repository";
export interface IEmployeeRepository extends BaseRepository<IEmployee>{

    getAdmin():Promise<IEmployee |null>

    getEmployees(search:RegExp, skip:number,limit:number):Promise<Array<IEmployee>>

    getEmployeeEmail(EmployeeId:string):Promise<string |undefined>

    getEmployeeByEmail(email:string):Promise<IEmployee|null>
 
    updateEmployee(EmployeeId: string, Employee: Partial<IEmployee>): Promise<IEmployee | null>;

    getEmployeeProfileDetails(EmployeeId: string): Promise<IEmployee | null>;

    getEmployeesRequested(companyId: string): Promise<IEmployee[]>;

    getApprovedEmployees(companyId: string): Promise<IEmployee[]>;

    getAllEmployees(companyId: string): Promise<IEmployee[]>;

    acceptEmployee(email: string): Promise<void>;

    getEmployeeByInviteToken(token: string): Promise<IEmployee | null>;

    getEmployeeWithPassword(employeeId: string): Promise<IEmployee | null>;


}