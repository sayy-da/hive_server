
export interface IAuthService{
    login(email:string,password:string):Promise<{ _id: string; email: string; role: string }>
}