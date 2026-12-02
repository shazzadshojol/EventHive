import {Role} from "../../types";

export interface SignupInputData {
    name: string;
    email: string;
    password: string;
    role?: Role;
}

export interface LoginInputData {
    email: string;
    password: string;
}

