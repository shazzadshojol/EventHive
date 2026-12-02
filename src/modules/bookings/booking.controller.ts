import {type NextFunction, type Request, type Response} from "express";
import {bookingService} from "./booking.service";

const createBooking = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const {event_id, tickets_booked} = req.body ?? {};
        const errors: { field: string; message: string }[] = [];

        if (!Number.isInteger(event_id) || event_id <= 0) {
            errors.push({field: "event_id", message: "Invalid event id"});
        }
        if (!Number.isInteger(tickets_booked) || tickets_booked <= 0) {
            errors.push({field: "tickets_booked", message: "Must be at least 1"});
        }

        if (errors.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Validation Error",
                errors,
            });
        }

        const booking = await bookingService.createBookingToDB(
            {event_id, tickets_booked},
            req.user!.id
        );

        return res.status(201).json({
            success: true,
            message: "Tickets booked successfully",
            data: booking,
        });
    } catch (error) {
        next(error);
    }
};

const getUserBookings = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const bookings = await bookingService.getUserBookingsFromDB(req.user!.id);

        return res.status(200).json({
            success: true,
            message: "Bookings retrieved successfully",
            data: bookings,
        });
    } catch (error) {
        next(error);
    }
};

const cancelBooking = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "Validation Error",
                errors: [{field: "id", message: "Invalid booking id"}],
            });
        }

        const booking = await bookingService.cancelBookingFromDB(
            id,
            req.user!.id
        );

        return res.status(200).json({
            success: true,
            message: "Booking cancelled successfully",
            data: booking,
        });
    } catch (error) {
        next(error);
    }
};

export const bookingController = {
    createBooking,
    getUserBookings,
    cancelBooking
};