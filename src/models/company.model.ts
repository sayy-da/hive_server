import {Schema,Document,model, Types} from "mongoose";

export interface ICompany extends Document{
    _id: Types.ObjectId;
    name: string,
    email:string,
    logo:string,
    count:number,
    address:string,
    password:string,
    isEmailVerified:boolean,
    status?: "active" | "inactive";
    googleId?: string;
}

const CompanySchema = new Schema<ICompany>({
  name: { type: String },
  email: { type: String, required: true, unique: true },
  logo: { type: String },
  count: { type: Number, default: 0 },
  address: { type: String },
  password: { type: String, select: false },
  isEmailVerified: { type: Boolean, default: false },
  status: { type: String, enum: ["active", "inactive"], default: "active" },
  googleId: { type: String, sparse: true, unique: true }
}, { timestamps: true }); 

export default model<ICompany>("Company",CompanySchema)

