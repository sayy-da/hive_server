import {ICompany} from '../../models/company.model'
import BaseRepository from "../../repositories/base.repository";
export interface ICompanyRepository extends BaseRepository<ICompany>{

    getCompanies(search:RegExp, skip:number,limit:number):Promise<Array<ICompany>>

    getCompanyById(CompanyId:string):Promise<ICompany|null>

    getCompanyEmail(CompanyId:string):Promise<string |undefined>

    getCompanyByEmail(email:string):Promise<ICompany|null>

    getCompanyByGoogleId(googleId: string): Promise<ICompany | null>;
 
    updateCompany(CompanyId: string, Company: Partial<ICompany>): Promise<ICompany | null>;

    getAllCompanies(): Promise<Array<ICompany>>;

    getCompanyWithPassword(companyId: string): Promise<ICompany | null>;
}