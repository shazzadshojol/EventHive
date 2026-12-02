import dotenv from "dotenv";
import path from "path";

dotenv.config();

dotenv.config({path: path.join(process.cwd(), ".env")});

const index = {
    port: process.env.PORT,
    connection_string: process.env.DATABASE_URL as string,
    jwt_secret: process.env.JWT_SECRET as string,
    refresh_secret: process.env.REFRESH_SECRET as string,
    jwt_expires_in: process.env.JWT_EXPIRES_IN as string,
}

export default index;