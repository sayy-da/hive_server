import { statusCode } from "../constants/http";
import { AuthMessage } from "../constants/responseMessage";
import { IOTPRepository } from "../interface/repositories/IOTP.repository";
import { IOTPService } from "../interface/services/IOTP.service";
import errorCreator from "../utils/customError";
import { sendMail } from "../utils/mailer";
import { generateOTP } from "../utils/OTP";



class OTPService implements IOTPService {
    constructor(
        private _OTPRepository: IOTPRepository
    ) { }

    public async generateAndStoreOTP(email: string, data: Record<string, any>): Promise<string> {
        const OTP = generateOTP()
        await this._OTPRepository.storeOTPData(email, OTP, data)

        return OTP
    }

    public async verifyOTP(email: string, OTP: string): Promise<void> {
        console.log(OTP)
        const data = await this._OTPRepository.getOTP(email)
        if (!data) {
            return errorCreator(AuthMessage.InvalidOTP, statusCode.UNAUTHORIZED)
        }
        console.log(OTP,data.otp,data,'otp service')
        if (OTP !== data.otp) {
            return errorCreator(AuthMessage.InvalidOTP, statusCode.UNAUTHORIZED)
        }

        await this._OTPRepository.markVerified(email)
    }

    public async getVerifiedOTPData(email: string): Promise<Record<string, any> | null> {
        console.log('getVerifyOTPDATA called')
        const OTPData = await this._OTPRepository.getOTP(email)
        console.log(OTPData,"OTPData")
        const storedData = await this._OTPRepository.getOTPData(email)
         console.log(storedData,'storedDATa')
         console.log(OTPData?.isVerified,"llll")
        if (!OTPData || !storedData) {
            return null
        }
        if (!OTPData.isVerified) {
            return null
        }
        return storedData
    }

    public async resendOTP(email: string): Promise<void> {
        const OTP  = generateOTP()

        await this._OTPRepository.updateOTP(email,OTP)

        sendMail(email,"OTP",OTP)
    }

    public async deleteOTP(email: string): Promise<void> {
        await this._OTPRepository.deleteOTP(email)
    }

}

export default OTPService