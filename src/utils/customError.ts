import { statusCode } from "../constants/http";
import {ICustomError} from "../interface/ICustomError"

const errorCreator = (message :string, status:number =statusCode.INTERNAL_SERVER_ERROR ):never =>{
 const err: ICustomError = new Error(message) as ICustomError
 err.status = status
 throw err
};

export default errorCreator

