import {z} from "zod"
import { employeeValidationRule } from "../constants/validationRule"


export const registerEmployeeValidator = (employee: any) => {
  const schema = z.object({
    email: employeeValidationRule.Email,
    companyId:employeeValidationRule.CompanyId
  });

  return schema.parse(employee);
};

export const completeEmployeeValidator = (employee: any) => {
  const schema = z.object({
    name: employeeValidationRule.Name,
    email: employeeValidationRule.Email,
    position: employeeValidationRule.Position,
    address: employeeValidationRule.Address,
    role: employeeValidationRule.Role.optional(),
    companyId: employeeValidationRule.CompanyId,
    status: employeeValidationRule.Status.optional(), 
  });

  return schema.parse(employee);
};


