import {LoginInputData, SignupInputData} from "./auth.interface";
import {pool} from "../../db";
import AppError from "../../errors/AppError";
import config from "../../config";
import jwt, {SignOptions} from "jsonwebtoken";
import bcrypt = require("bcrypt");


const signupUserToDB = async (payload: SignupInputData) => {
    const {name, email, password, role = "attendee"} = payload;

    const hasPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(`
                INSERT INTO users (name, email, password, role)
                VALUES ($1, $2, $3, $4) ON CONFLICT (email) 
        DO NOTHING RETURNING id,name,email,role,created_at,updated_at`,
        [name, email, hasPassword, role]
    )

    const userData = result.rows[0];

    if (!userData) {
        throw new AppError(409, "Email already registered");
    }
    return userData;
}

const loginUserToDB = async (payload: LoginInputData) => {

    const result = await pool.query(
        `SELECT id, name, email, password, role
         FROM users
         WHERE email = $1`,
        [payload.email]
    );
    const userData = result.rows[0];

    if (!userData) {
        throw new AppError(401, "Invalid email or password");
    }

    const matchPassword = await bcrypt.compare(payload.password, userData.password);
    if (!matchPassword) {
        throw new AppError(401, "Invalid email or password");
    }

    if (!config.jwt_secret || !config.jwt_expires_in) {
        throw new Error("JWT configuration is missing");
    }
    const jwt_payload = {id: userData.id, role: userData.role};
    const expiresIn = {expiresIn: config.jwt_expires_in as SignOptions["expiresIn"]}
    const token = jwt.sign(jwt_payload, config.jwt_secret, expiresIn
    );

    const user = {id: userData.id, name: userData.name, email: userData.email, role: userData.role};

    return {token, user};
}

export const authService = {
    signupUserToDB,
    loginUserToDB
}