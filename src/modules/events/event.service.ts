import {pool} from "../../db";
import type {CreateEventInputData, UpdateEventInputData} from "./event.interface";
import AppError from "../../errors/AppError";
import type {Role} from "../../types";

const createEventToDB = async (
    payload: CreateEventInputData,
    organizerId: number
) => {
    const {
        title,
        description,
        category,
        date,
        location,
        total_seats,
        price,
    } = payload;

    const result = await pool.query(
        `INSERT INTO events
         (title, description, category, date, location,
          total_seats, available_seats, price, organizer_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
        [
            title,
            description,
            category,
            date,
            location,
            total_seats,
            total_seats,
            price,
            organizerId,
        ]
    );

    return result.rows[0];
};

const getAllEventsFromDB = async (search?: string) => {
    if (search) {
        const result = await pool.query(
            `SELECT *
             FROM events
             WHERE title ILIKE $1
                OR description ILIKE $1
             ORDER BY created_at DESC`,
            [`%${search}%`]
        );

        return result.rows;
    }

    const result = await pool.query(
        `SELECT *
         FROM events
         ORDER BY created_at DESC`
    );

    return result.rows;
};

const getSingleEventFromDB = async (id: number) => {
    const eventResult = await pool.query(
        "SELECT * FROM events WHERE id = $1",
        [id]
    );

    const event = eventResult.rows[0];

    if (!event) {
        throw new AppError(404, "Event not found");
    }

    const organizerResult = await pool.query(
        "SELECT id, name, email FROM users WHERE id = $1",
        [event.organizer_id]
    );

    return {
        ...event,
        organizer: organizerResult.rows[0],
    };
};


const updateEventToDB = async (
    id: number,
    payload: UpdateEventInputData,
    organizerId: number,
    role: Role
) => {
    const eventResult = await pool.query(
        "SELECT organizer_id FROM events WHERE id = $1",
        [id]
    );
    const event = eventResult.rows[0];

    if (!event) {
        throw new AppError(404, "Event not found");
    }
    if (role !== "organizer" || event.organizer_id !== organizerId) {
        throw new AppError(403, "Forbidden");
    }

    const allowedFields: (keyof UpdateEventInputData)[] = [
        "title", "description", "category", "date",
        "location", "total_seats", "price",
    ];

    const updates: string[] = [];
    const values: (string | number)[] = [];

    for (const field of allowedFields) {
        const value = payload[field];

        if (value !== undefined) {
            updates.push(`${field} = $${values.length + 1}`);
            values.push(value);
        }
    }

    if (payload.total_seats !== undefined) {
        const soldResult = await pool.query(
            `SELECT COALESCE(SUM(tickets_booked), 0) ::integer AS sold
             FROM bookings
             WHERE event_id = $1
               AND status = 'confirmed'`,
            [id]
        );

        const sold = soldResult.rows[0].sold;
        const availableSeats = payload.total_seats - sold;

        if (availableSeats < 0) {
            throw new AppError(400, "Total seats cannot be lower than tickets sold");
        }

        updates.push(`available_seats = $${values.length + 1}`);
        values.push(availableSeats);
    }

    values.push(id);
    const result = await pool.query(
        `UPDATE events
         SET ${updates.join(", ")},
             updated_at = NOW()
         WHERE id = $${values.length} RETURNING *`,
        values
    );

    return result.rows[0];
};

const deleteEventFromDB = async (id: number, organizerId: number, role: Role) => {
    const eventResult = await pool.query(
        "SELECT organizer_id FROM events WHERE id = $1",
        [id]
    );
    const event = eventResult.rows[0];

    if (!event) {
        throw new AppError(404, "Event not found");
    }

    if (role !== "organizer" || event.organizer_id !== organizerId) {
        throw new AppError(403, "Forbidden");
    }

    const bookingResult = await pool.query(
        `SELECT 1
         FROM bookings
         WHERE event_id = $1
           AND status = 'confirmed' LIMIT 1`,
        [id]
    );

    if (bookingResult.rows.length > 0) {
        throw new AppError(400, "Cannot delete event with confirmed bookings");
    }

    await pool.query("DELETE FROM events WHERE id = $1", [id]);
};

export const eventService = {
    createEventToDB,
    getAllEventsFromDB,
    getSingleEventFromDB,
    updateEventToDB,
    deleteEventFromDB
};
