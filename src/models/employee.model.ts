import {Document,ObjectId,Schema,model} from "mongoose";

export interface IEmployee extends Document{
    name: string,
    email:string,
    position:string,
    address:string,
    password?: string,
    role:"admin"|"user",
    companyId:String,
    status:"pending"|"active"|"inactive",
    inviteTokenHash?: string, // Changed from inviteToken to hashed version
    inviteTokenExpiry?: Date,
    isEmailVerified:boolean,
    characterTexture?: string
}

const EmployeeSchema : Schema<IEmployee>=new Schema({
  name: { type: String }, 
  email: { type: String, required: true, unique: true },
  position: { type: String },
  address:{type:String},
  password: { type: String, select: false },
  role: { type: String, enum: ["admin", "user"], default: "user" },
  companyId: { type: String, ref: "Company", required: true },
  status:{type: String, enum: [ "pending", "active", "inactive"], default: "pending" },
  inviteTokenHash: { type: String, index: true }, // Changed to hash for security
  inviteTokenExpiry: { type: Date },
  isEmailVerified: { type: Boolean, default: false },
  characterTexture: { type: String, enum: ["adam", "ash", "lucy", "nancy"], default: "adam" }
}, { timestamps: true });

export default model<IEmployee>("Employee",EmployeeSchema)
