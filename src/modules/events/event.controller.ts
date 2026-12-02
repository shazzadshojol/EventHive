import {type NextFunction, type Request, type Response} from "express";
import {eventService} from "./event.service";

const createEvent = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const {
            title,
            description,
            category,
            date,
            location,
            total_seats,
            price,
        } = req.body ?? {};

        const errors: { field: string; message: string }[] = [];

        if (typeof title !== "string" || title === "") {
            errors.push({field: "title", message: "Title is required"});
        }
        if (typeof description !== "string" || description === "") {
            errors.push({field: "description", message: "Description is required"});
        }
        if (typeof category !== "string" || category === "") {
            errors.push({field: "category", message: "Category is required"});
        }
        if (
            typeof date !== "string" ||
            date === "" ||
            Number.isNaN(Date.parse(date))
        ) {
            errors.push({field: "date", message: "Valid date is required"});
        }
        if (typeof location !== "string" || location === "") {
            errors.push({field: "location", message: "Location is required"});
        }
        if (!Number.isInteger(total_seats) || total_seats <= 0) {
            errors.push({field: "total_seats", message: "Must be greater than 0"});
        }
        if (typeof price !== "number" || price < 0) {
            errors.push({field: "price", message: "Must be 0 or greater"});
        }

        if (errors.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Validation Error",
                errors,
            });
        }

        const event = await eventService.createEventToDB(req.body, req.user!.id);

        return res.status(201).json({
            success: true,
            message: "Event created successfully",
            data: event,
        });
    } catch (error) {
        next(error);
    }
};

const getAllEvents = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const search = typeof req.query.search === "string"
            ? req.query.search
            : undefined;

        const events = await eventService.getAllEventsFromDB(search);

        return res.status(200).json({
            success: true,
            message: "Events retrieved successfully",
            data: events,
        });
    } catch (error) {
        next(error);
    }
};


const getSingleEvent = async (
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
                errors: [{field: "id", message: "Invalid event id"}],
            });
        }

        const event = await eventService.getSingleEventFromDB(id);

        return res.status(200).json({
            success: true,
            message: "Event retrieved successfully",
            data: event,
        });
    } catch (error) {
        next(error);
    }
};

const updateEvent = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const id = Number(req.params.id);
        const body = req.body ?? {};
        const errors: { field: string; message: string }[] = [];

        if (!Number.isInteger(id) || id <= 0) {
            errors.push({field: "id", message: "Invalid event id"});
        }

        const allowedFields = [
            "title", "description", "category", "date",
            "location", "total_seats", "price",
        ];
        const keys = Object.keys(body);

        if (keys.length === 0 || keys.some(key => !allowedFields.includes(key))) {
            errors.push({field: "body", message: "Invalid or empty update body"});
        }

        for (const field of ["title", "description", "category", "location"]) {
            if (
                body[field] !== undefined &&
                (typeof body[field] !== "string" || body[field] === "")
            ) {
                errors.push({field, message: "Invalid value"});
            }
        }

        if (
            body.date !== undefined &&
            (typeof body.date !== "string" ||
                Number.isNaN(Date.parse(body.date)))
        ) {
            errors.push({field: "date", message: "Invalid date"});
        }

        if (
            body.total_seats !== undefined &&
            (!Number.isInteger(body.total_seats) || body.total_seats <= 0)
        ) {
            errors.push({field: "total_seats", message: "Must be greater than 0"});
        }

        if (
            body.price !== undefined &&
            (typeof body.price !== "number" || body.price < 0)
        ) {
            errors.push({field: "price", message: "Must be 0 or greater"});
        }

        if (errors.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Validation Error",
                errors,
            });
        }

        const event = await eventService.updateEventToDB(id, body, req.user!.id, req.user!.role);

        return res.status(200).json({
            success: true,
            message: "Event updated successfully",
            data: event,
        });
    } catch (error) {
        next(error);
    }
};

const deleteEvent = async (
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
                errors: [{field: "id", message: "Invalid event id"}],
            });
        }

        await eventService.deleteEventFromDB(id, req.user!.id, req.user!.role);

        return res.status(200).json({
            success: true,
            message: "Event deleted successfully",
            data: null,
        });
    } catch (error) {
        next(error);
    }
};

export const eventController = {
    createEvent,
    getAllEvents,
    getSingleEvent,
    updateEvent,
    deleteEvent
};
