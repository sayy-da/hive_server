import { hashSync,compareSync } from "bcrypt";
import { PASSWORD_SALT_ROUNDS } from "../constants/env";


export const hashPassword= (password:string):string =>{
    return hashSync(password,PASSWORD_SALT_ROUNDS)
}

export const comparePassword = ( password:string, hashPassword:string):boolean =>{
    return compareSync(password,hashPassword)
}