import { IOTPRepository } from "../interface/repositories/IOTP.repository";
import { IOTPSchema } from "../interface/services/IOTP.service";
import { redisClient } from "../config/db/redis";

class OTPRepository implements IOTPRepository{

    public async storeOTPData(email: string, otp: string, data: Record<string, any>): Promise<void> {
        console.log(`[OTP] Email:${email} | OTP: ${otp}`)
        console.log(data,'iii')
   await redisClient.setEx(`otp:${email}`,300,JSON.stringify({otp}))
   await redisClient.setEx(`company:${email}`,300,JSON.stringify(data))
    }

    public async updateOTP(email: string, otp: string): Promise<void> {
         console.log(`[OTP] Email:${email} | OTP: ${otp}`)
   await redisClient.setEx(`otp:${email}`,300,JSON.stringify({otp}))
    }

    public async getOTP(email: string): Promise<IOTPSchema | null> {
 console.log('getOTPcalled',email)
        const otpDataString = await redisClient.get(`otp:${email}`)
        console.log(otpDataString,'otp data')
        if(!otpDataString){
            return null
        }
        return JSON.parse(otpDataString) as IOTPSchema
    }

    public async getOTPData(email: string): Promise<Record<string, any> | null> {
        console.log("getOTPDATA")
        const storedDataString = await redisClient.get(`company:${email}`)
        console.log(storedDataString, "gett otpssss")
        if(!storedDataString){
            return null
        }
        return JSON.parse(storedDataString) as Record<string,any>
    }

    public async markVerified(email: string): Promise<void> {
        const otpDataString = await redisClient.get(`otp:${email}`)
        console.log(otpDataString,'lll')
        if(otpDataString){
            const otpData = JSON.parse(otpDataString)
            await redisClient.setEx(`otp:${email}`,300,JSON.stringify({...otpData, isVerified:true}))
        }
    }

    public async deleteOTP(email: string): Promise<void> {
        await redisClient.del(`otp:${email}`)
        await redisClient.del(`company:${email}`)
    }
}

export default OTPRepository