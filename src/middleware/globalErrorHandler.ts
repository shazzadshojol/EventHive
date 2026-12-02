import {NextFunction, Request, Response} from "express";
import AppError from "../errors/AppError";

const globalErrorHandler = (
    err: any,
    req: Request,
    res: Response,
    next: NextFunction
) => {
    if (err?.type === "entity.parse.failed") {
        return res.status(400).json({
            success: false,
            message: "Validation Error",
            errors: [{field: "body", message: "Invalid JSON body"}],
        });
    }

    if (err instanceof AppError) {
        return res.status(err.statusCode).json({
            success: false,
            message: err.message,
        });
    }

    console.error(err);

    return res.status(500).json({
        success: false,
        message: "Internal Server Error",
    });
};

export default globalErrorHandler;
