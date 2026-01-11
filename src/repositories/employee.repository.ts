import { IEmployee } from "../models/employee.model";
import { IEmployeeRepository } from "../interface/repositories/IEmployee.repository";
import { Model } from "mongoose";
import BaseRepository from "./base.repository";

class EmployeeRepository extends BaseRepository<IEmployee> implements IEmployeeRepository {
    constructor(private _Employee: Model<IEmployee>) {
        super(_Employee)
    }

    public async getAdmin(): Promise<IEmployee | null> {
        return await this._Employee.findOne({ role: "admin" })
    }

    public async getEmployees(search: RegExp, skip: number, limit: number): Promise<Array<IEmployee>> {
        return await this._Employee.find(
            { email: search },
            { name: 1, email: 1, role: 1 }
        ).skip(skip).limit(limit)
    }

    public async getEmployeeEmail(EmployeeId: string): Promise<string | undefined> {
        const employee = await this._Employee.findById(EmployeeId, { email: 1 })
        return employee?.email;
    }

    public async getEmployeeByEmail(email: string): Promise<IEmployee | null> {
        return await this._Employee.findOne({ email })
    }

    public async updateEmployee(EmployeeId: string, Employee: Partial<IEmployee>): Promise<IEmployee | null> {
        return await this._Employee.findByIdAndUpdate(EmployeeId, Employee, { new: true })
    }

   public async getEmployeeProfileDetails(EmployeeId: string): Promise<IEmployee | null> {
  const employee = await this._Employee.findById(EmployeeId); 
  return employee;
}

async getEmployeesRequested(companyId: string): Promise<IEmployee[]> {
  return this._Employee.find({
    companyId,
    status: "pending"
  });
}

async getApprovedEmployees(companyId: string): Promise<IEmployee[]> {
  return this._Employee.find({
    companyId,
    status: "active"
  });
}

async getAllEmployees(companyId: string): Promise<IEmployee[]> {
  return this._Employee.find({
    companyId
  }).sort({ createdAt: -1 });
}

public async acceptEmployee(email: string): Promise<void> {
  await this._Employee.findOneAndUpdate(
    { email },
    { status: "active" }
  );
}

public async getEmployeeByInviteToken(token: string): Promise<IEmployee | null> {
  // Hash the token to compare with stored hash
  const crypto = require('crypto');
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  
  return await this._Employee.findOne({ 
    inviteTokenHash: tokenHash, 
    inviteTokenExpiry: { $gt: new Date() },
    status: 'pending'
  }).select("+password");
}

public async getEmployeeWithPassword(employeeId: string): Promise<IEmployee | null> {
  return await this._Employee.findById(employeeId).select("+password");
}

}

export default EmployeeRepository