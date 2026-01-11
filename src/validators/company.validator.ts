import { z} from 'zod'
import { companyValidationRule } from '../constants/validationRule'


export const registercompanyValidator = (company:any) =>{

    const schema = z.object({
        email:companyValidationRule.Email
    })

    return schema.parse(company)
}

export const completeRegisterValidator = (data: any) => {
  const schema = z.object({
    email: companyValidationRule.Email,
    name: companyValidationRule.name,
    count: z.number().int().min(1, "Count must be at least 1"),
    address: z.string().min(5, "Address must be at least 5 characters"),
    password: companyValidationRule.Password,
  });

  return schema.parse(data);
};

export const loginCompanyValidator = (data: any) => {
  const schema = z.object({
    email: companyValidationRule.Email,
    password: companyValidationRule.Password,
  });

  return schema.parse(data);
};
