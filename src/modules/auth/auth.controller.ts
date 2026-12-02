import {NextFunction, Request, Response} from "express";
import {authService} from "./auth.service";

const signupUser = async (req: Request, res: Response, next: NextFunction) => {
    try {

        const {name, email, password, role} = req.body ?? {};
        const errors: { field: string; message: string }[] = [];

        if (typeof name !== "string" || name === "") {
            errors.push({field: "name", message: "Name is required"});
        }
        if (typeof email !== "string" || email === "") {
            errors.push({field: "email", message: "Email is required"});
        }
        if (typeof password !== "string" || password === "") {
            errors.push({field: "password", message: "Password is required"});
        }
        if (role !== undefined && role !== "attendee" && role !== "organizer") {
            errors.push({field: "role", message: "Invalid role"});
        }

        if (errors.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Validation Error",
                errors,
            });
        }

        const userData = await authService.signupUserToDB(req.body)


        return res.status(201).json(
            {
                success: true,
                message: "User registered successfully",
                data: userData,

            }
        );
    } catch (error) {
        next(error);
    }
}

const loginUser = async (req: Request, res: Response, next: NextFunction) => {
    try {

        const {email, password} = req.body ?? {};
        const errors: { field: string; message: string }[] = [];

        if (typeof email !== "string" || email === "") {
            errors.push({field: "email", message: "Email is required"});
        }
        if (typeof password !== "string" || password === "") {
            errors.push({field: "password", message: "Password is required"});
        }

        if (errors.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Validation Error",
                errors,
            });
        }

        const userData = await authService.loginUserToDB(req.body)


        return res.status(200).json(
            {
                success: true,
                message: "Login successful",
                data: userData,

            }
        );
    } catch (error) {
        next(error);
    }
}


export const authController = {signupUser, loginUser};