import dbInit from "./db";
import app from "./app";
import config from "./config";

const main = async () => {
    try {
        await dbInit();

        app.listen(config.port, () => {
            console.log(`Server started on port ${config.port}`);
        })

    } catch (error) {
        console.error("Server startup failed:", error);
    }
}

void main()