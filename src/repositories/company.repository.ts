import { ICompany } from "../models/company.model";
import { ICompanyRepository } from "../interface/repositories/ICompany.repository";
import { Model } from "mongoose";
import BaseRepository from "./base.repository";

class CompanyRepository extends BaseRepository<ICompany> implements ICompanyRepository {
    constructor(private _Company: Model<ICompany>) {
        super(_Company)
    }

    public async getCompanies(search: RegExp, skip: number, limit: number): Promise<Array<ICompany>> {
        return await this._Company.find(
            { email: search },
            { name: 1, email: 1, role: 1 }
        ).skip(skip).limit(limit)
    }

    public async getCompanyEmail(CompanyId: string): Promise<string | undefined> {
        const company = await this._Company.findById(CompanyId, { email: 1 })
        return company?.email;
    }
    public async getCompanyById(CompanyId: string): Promise<ICompany | null> {
        return await this._Company.findById(CompanyId)
    }


    public async getCompanyByEmail(email: string): Promise<ICompany | null> {
        return await this._Company.findOne({ email }).select('+password')
    }

    public async getCompanyByGoogleId(googleId: string): Promise<ICompany | null> {
        return await this._Company.findOne({ googleId })
    }

    public async updateCompany(CompanyId: string, Company: Partial<ICompany>): Promise<ICompany | null> {
        return await this._Company.findByIdAndUpdate(CompanyId, Company, { new: true })
    }

    public async getAllCompanies(): Promise<Array<ICompany>> {
        return await this._Company.find().select('-password').sort({ createdAt: -1 })
    }

    public async getCompanyWithPassword(companyId: string): Promise<ICompany | null> {
        return await this._Company.findById(companyId).select('+password')
    }
}

export default CompanyRepository