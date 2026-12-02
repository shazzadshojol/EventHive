import {Role} from "../types";
import {type NextFunction, type Request, type Response} from "express";
import jwt, {JwtPayload} from "jsonwebtoken";
import config from "../config";
import {pool} from "../db";

const authMiddleware = (...roles: Role[]) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            const authorization = req.headers.authorization;
            const token = authorization?.startsWith("Bearer ")
                ? authorization.slice(7)
                : authorization;

            if (!token) {
                res.status(401).json({
                    success: false,
                    message: "Unauthorized access",
                });
                return;
            }

            const decoded = jwt.verify(token, config.jwt_secret) as JwtPayload;

            if (
                typeof decoded.id !== "number" ||
                (decoded.role !== "attendee" && decoded.role !== "organizer")
            ) {
                res.status(401).json({
                    success: false,
                    message: "Invalid token payload",
                });
                return;
            }

            const result = await pool.query
            (`SELECT id, role
              FROM users
              WHERE id = $1`, [decoded.id])


            const user = result.rows[0];


            if (!user) {
                res.status(401).json({
                    success: false,
                    message: "Unauthorized access",
                });
                return;
            }

            if (roles.length > 0 && !roles.includes(user.role as Role)) {
                res.status(403).json({
                    success: false,
                    message: "Forbidden",
                });
                return;
            }

            req.user = decoded;
            next();


        } catch (error) {

            if (
                error instanceof jwt.JsonWebTokenError ||
                error instanceof jwt.TokenExpiredError
            ) {
                res.status(401).json({
                    success: false,
                    message: "Invalid or expired token",
                });
                return;
            }

            next(error);

        }
    }
}

export default authMiddleware;