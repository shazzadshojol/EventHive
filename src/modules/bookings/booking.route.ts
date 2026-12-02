import {Router} from "express";
import authMiddleware from "../../middleware/auth.middleware";
import {bookingController} from "./booking.controller";

const router = Router();

router.post(
    "/",
    authMiddleware("attendee", "organizer"),
    bookingController.createBooking
);

router.get(
    "/",
    authMiddleware("attendee", "organizer"),
    bookingController.getUserBookings
);

router.patch(
    "/:id/cancel",
    authMiddleware("attendee", "organizer"),
    bookingController.cancelBooking
);

export const bookingRouter = router;