import { ErrorRequestHandler } from "express";
import { statusCode } from "../constants/http";
import { ICustomError } from "../interface/ICustomError";

const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
    console.error(`PATH: ${req.path}`, error);
    
    const customError = error as ICustomError;
    const status = customError.status || statusCode.INTERNAL_SERVER_ERROR;
    const message = error.message || "Internal Server Error";
    
    return res.status(Number(status)).json({ 
        error: message,
        ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
    });
}

export default errorHandler