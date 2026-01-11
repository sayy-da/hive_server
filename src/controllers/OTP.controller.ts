import { Request,Response,NextFunction } from "express";
import { IOTPService } from "../interface/services/IOTP.service";
import binder from "../utils/binder";
import { statusCode } from "../constants/http";
import { successResponse } from "../utils/responseCreators";
import { AuthMessage } from "../constants/responseMessage";


class OTPController{
constructor(private _OTPService:IOTPService){
    binder(this)
}

    public async verifyOTP(req:Request,res:Response,next:NextFunction){
        try {
            const {email,OTP} = req.body
            await this._OTPService.verifyOTP(email,OTP)
            res.status(statusCode.OK).json(successResponse(AuthMessage.OtpVerified))
        } catch (error) {
            next(error)
        }
    }

public async resend(req:Request,res:Response,next:NextFunction){
    try {
        const {email} =req.params
        await this._OTPService.resendOTP(email)
        res.status(statusCode.OK).json(successResponse(AuthMessage.OTPResent))
    } catch (error) {
        next(error)
    }
}
}

export default OTPController