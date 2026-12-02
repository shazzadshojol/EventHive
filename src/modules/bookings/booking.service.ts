import {pool} from "../../db";
import AppError from "../../errors/AppError";
import type {CreateBookingInputData} from "./booking.interface";

const createBookingToDB = async (
    payload: CreateBookingInputData,
    attendeeId: number
) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const eventResult = await client.query(
            `SELECT id, organizer_id, date, price, available_seats
             FROM events
             WHERE id = $1
                 FOR
            UPDATE`,
            [payload.event_id]
        );
        const event = eventResult.rows[0];

        if (!event) {
            throw new AppError(404, "Event not found");
        }
        if (event.organizer_id === attendeeId) {
            throw new AppError(403, "You cannot book your own event");
        }
        if (new Date(event.date).getTime() <= Date.now()) {
            throw new AppError(400, "Event has already passed");
        }
        if (event.available_seats < payload.tickets_booked) {
            throw new AppError(400, "Insufficient available seats for this event");
        }

        const totalPrice = Number(event.price) * payload.tickets_booked;

        await client.query(
            `UPDATE events
             SET available_seats = available_seats - $1,
                 updated_at      = NOW()
             WHERE id = $2`,
            [payload.tickets_booked, payload.event_id]
        );

        const bookingResult = await client.query(
            `INSERT INTO bookings
                 (event_id, attendee_id, tickets_booked, total_price, status)
             VALUES ($1, $2, $3, $4, 'confirmed') RETURNING *`,
            [payload.event_id, attendeeId, payload.tickets_booked, totalPrice]
        );

        await client.query("COMMIT");
        return bookingResult.rows[0];
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

const getUserBookingsFromDB = async (attendeeId: number) => {
    const result = await pool.query(
        `SELECT b.id,
                b.tickets_booked,
                b.total_price,
                b.status,
                b.created_at,
                e.id       AS event_id,
                e.title    AS event_title,
                e.date     AS event_date,
                e.location AS event_location
         FROM bookings b
                  JOIN events e ON e.id = b.event_id
         WHERE b.attendee_id = $1
         ORDER BY b.created_at DESC, b.id DESC`,
        [attendeeId]
    );

    return result.rows.map(row => ({
        id: row.id,
        event: {
            id: row.event_id,
            title: row.event_title,
            date: row.event_date,
            location: row.event_location,
        },
        tickets_booked: row.tickets_booked,
        total_price: row.total_price,
        status: row.status,
        created_at: row.created_at,
    }));
};

const cancelBookingFromDB = async (id: number, attendeeId: number) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const result = await client.query(
            `SELECT b.*, e.date AS event_date
             FROM bookings b
                      JOIN events e ON e.id = b.event_id
             WHERE b.id = $1
                 FOR UPDATE OF b, e`,
            [id]
        );
        const booking = result.rows[0];

        if (!booking) {
            throw new AppError(404, "Booking not found");
        }
        if (booking.attendee_id !== attendeeId) {
            throw new AppError(403, "Forbidden");
        }
        if (booking.status === "cancelled") {
            throw new AppError(409, "Booking already cancelled");
        }
        if (new Date(booking.event_date).getTime() <= Date.now()) {
            throw new AppError(400, "Event has already started");
        }

        const cancelled = await client.query(
            `UPDATE bookings
             SET status     = 'cancelled',
                 updated_at = NOW()
             WHERE id = $1 RETURNING *`,
            [id]
        );

        await client.query(
            `UPDATE events
             SET available_seats = available_seats + $1,
                 updated_at      = NOW()
             WHERE id = $2`,
            [booking.tickets_booked, booking.event_id]
        );

        await client.query("COMMIT");
        return cancelled.rows[0];
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

export const bookingService = {
    createBookingToDB,
    getUserBookingsFromDB,
    cancelBookingFromDB
};