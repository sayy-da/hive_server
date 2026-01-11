import { CookieOptions } from "express";
import { REFRESH_TOKEN_EXPIRY_DAY } from "../constants/env";


export const refreshTokenCookieOptions: CookieOptions ={
    httpOnly:true,
    secure: process.env.NODE_ENV === "production", // Only use secure cookies in production (HTTPS)
    sameSite: process.env.NODE_ENV === "production" ? "strict" : "lax", // "lax" for development to allow cross-site requests
    maxAge:REFRESH_TOKEN_EXPIRY_DAY * 24 *60 * 60 * 1000
}