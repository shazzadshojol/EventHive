import express, {Application} from "express";
import {authRouter} from "./modules/auth/auth.route";
import globalErrorHandler from "./middleware/globalErrorHandler";
import {eventRouter} from "./modules/events/event.route";
import {bookingRouter} from "./modules/bookings/booking.route";

const app: Application = express();
app.use(express.json());
const vUrl = "/api/v1";
app.use(`${vUrl}/auth`, authRouter);
app.use(`${vUrl}/events`, eventRouter);
app.use(`${vUrl}/bookings`, bookingRouter);

app.use(globalErrorHandler);


export default app;