# EventHive API

EventHive is a REST API for community events and ticket bookings. Organizers manage events; attendees and organizers can book other organizers' events. PostgreSQL stores users, events, bookings, and seat availability.

## Links

- Live API: https://event-hive-pearl.vercel.app
- Public event list: https://event-hive-pearl.vercel.app/api/v1/events
- Source code: https://github.com/shazzadshojol/EventHive
- Interview video: **Pending upload. The unlisted YouTube link will be added before final submission.**

The API base path is `/api/v1`. The root URL (`/`) has no route; use the endpoints below.

## Technology and structure

- Node.js 24.x, TypeScript in strict mode, Express 5
- PostgreSQL with the native `pg` Pool and parameterized SQL; no ORM
- `bcrypt` with 10 salt rounds for password hashing
- `jsonwebtoken` for access tokens
- Feature modules under `src/modules/auth`, `src/modules/events`, and `src/modules/bookings`, each with route, controller, and service files
- Centralized error handling through `AppError` and `globalErrorHandler`

The three PostgreSQL tables are `users`, `events`, and `bookings`. Constraints enforce unique emails, valid roles and booking statuses, nonnegative prices and available seats, positive ticket and seat counts, and foreign keys. A booking's event foreign key uses `ON DELETE CASCADE` for cancelled bookings after an event is deleted.

## Run locally

1. Install Node.js 24.x and PostgreSQL access (for example, a Neon database).
2. Clone the repository and install packages:

   ```bash
   git clone https://github.com/shazzadshojol/EventHive.git
   cd EventHive
   npm install
   ```

3. Set the variables in `.env`. `.env.example` shows the required names:

   ```dotenv
   PORT=3001
   DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
   JWT_SECRET=replace-with-your-own-secret
   JWT_EXPIRES_IN=7d
   ```

   `DATABASE_URL` must point to a PostgreSQL database. `JWT_SECRET` signs and verifies access tokens; `JWT_EXPIRES_IN` controls their lifetime. The server creates the required tables if they do not exist.

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Use `http://localhost:3001/api/v1` as the local API base URL. To build and run the compiled server:

   ```bash
   npm run build
   npm start
   ```

The build creates `dist/server.js`. For the Vercel CLI deployment described in `vercel.json`, run `npm run build` before `vercel --prod` and set the same environment variables for the Production environment in Vercel.

## Authentication and response format

Protected routes accept either of these headers:

```http
Authorization: Bearer <JWT_TOKEN>
Authorization: <JWT_TOKEN>
```

The JWT contains the user's `id` and `role`. The middleware verifies the token, confirms the user exists, and places the decoded payload on `req.user`. Missing, malformed, or expired tokens return `401`; insufficient role or ownership returns `403`.

Successful responses use `{ "success": true, "message": "...", "data": ... }`. Errors use `{ "success": false, "message": "..." }`; validation errors also include `errors: [{ "field": "...", "message": "..." }]`. The API does not return passwords or stack traces.

## API endpoints

### 1. Register a user

`POST /api/v1/auth/signup` — Public. `role` is optional and defaults to `attendee`; accepted roles are `attendee` and `organizer`.

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

**201:** `message` is `User registered successfully`; `data` contains `id`, `name`, `email`, `role`, `created_at`, and `updated_at`. The password is never returned. **400:** invalid or missing input. **409:** email already registered.

### 2. Log in

`POST /api/v1/auth/login` — Public.

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

**200:** `message` is `Login successful`; `data` contains `token` and `user` (`id`, `name`, `email`, `role`). **400:** missing input. **401:** invalid email or password; both cases use the same error message.

### 3. Create an event

`POST /api/v1/events` — Organizer token required.

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into TypeScript and Express.",
  "category": "tech",
  "date": "2027-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

**201:** `message` is `Event created successfully`; `data` contains the event's `id`, supplied fields, `available_seats` (initially equal to `total_seats`), `organizer_id` from the token, `created_at`, and `updated_at`. Price is stored to two decimal places. **400:** validation failure. **401:** missing or invalid token. **403:** caller is not an organizer.

### 4. List and search events

`GET /api/v1/events` — Public. Optional `?search=TypeScript` performs a case-insensitive partial search in `title` and `description`. Results are ordered by newest `created_at` first.

**200:** `message` is `Events retrieved successfully`; `data` is an array of event objects (or `[]` when nothing matches). Each event contains `id`, `title`, `description`, `category`, `date`, `location`, `total_seats`, `available_seats`, `price`, `organizer_id`, `created_at`, and `updated_at`.

### 5. Get one event

`GET /api/v1/events/:id` — Public.

**200:** `message` is `Event retrieved successfully`; `data` contains the event fields above plus `organizer: { id, name, email }`. **400:** invalid ID. **404:** event not found.

### 6. Update an event

`PATCH /api/v1/events/:id` — Authenticated organizer who owns the event. Supply at least one of `title`, `description`, `category`, `date`, `location`, `total_seats`, or `price`.

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

Only supplied fields change. If `total_seats` changes, `available_seats` becomes the new total minus tickets in confirmed bookings; a total below tickets already sold is rejected. Changing price affects future bookings only. `updated_at` is refreshed.

**200:** `message` is `Event updated successfully`; `data` is the updated event. **400:** invalid/empty body or total below tickets sold. **401:** missing/invalid token. **403:** wrong role or owner. **404:** event not found.

### 7. Delete an event

`DELETE /api/v1/events/:id` — Authenticated organizer who owns the event.

Confirmed bookings block deletion. When deletion is allowed, cancelled bookings for that event are removed by the database cascade.

**200:** `message` is `Event deleted successfully`; `data` is `null`. **400:** confirmed bookings exist or invalid ID. **401:** missing/invalid token. **403:** wrong role or owner. **404:** event not found.

### 8. Book event tickets

`POST /api/v1/bookings` — Authenticated attendee or organizer.

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

The event must exist and be in the future. Its organizer cannot book it. Available seats must cover the requested positive ticket count. The API calculates `total_price` from the event's price, reduces `available_seats`, and creates a `confirmed` booking in a database transaction.

**201:** `message` is `Tickets booked successfully`; `data` contains `id`, `event_id`, `attendee_id`, `tickets_booked`, `total_price`, `status`, `created_at`, and `updated_at`. **400:** invalid input, past event, or insufficient seats. **401:** missing/invalid token. **403:** organizer booking their own event. **404:** event not found.

### 9. Get my bookings

`GET /api/v1/bookings` — Authenticated attendee or organizer. Returns only the token owner's bookings, newest first.

**200:** `message` is `Bookings retrieved successfully`; `data` is an array (or `[]`). Each item contains `id`, nested `event: { id, title, date, location }`, `tickets_booked`, `total_price`, `status`, and `created_at`. **401:** missing/invalid token.

### 10. Cancel a booking

`PATCH /api/v1/bookings/:id/cancel` — Authenticated owner of the booking.

A booking cannot be cancelled after its event starts or twice. Successful cancellation changes status to `cancelled`, restores `tickets_booked` to the event's `available_seats`, and refreshes `updated_at` on both records.

**200:** `message` is `Booking cancelled successfully`; `data` is the updated booking, with `id`, `event_id`, `attendee_id`, `tickets_booked`, `total_price`, `status`, `created_at`, and `updated_at`. **400:** invalid ID or event already started. **401:** missing/invalid token. **403:** booking belongs to another user. **404:** booking not found. **409:** already cancelled.

## HTTP status summary

| Status | Meaning |
| --- | --- |
| `200` | Successful GET, PATCH, or DELETE |
| `201` | Successful signup, event creation, or booking |
| `400` | Validation failure or rejected business rule |
| `401` | Missing, expired, or invalid token; or incorrect login credentials |
| `403` | Wrong role or resource ownership |
| `404` | Requested event or booking not found |
| `409` | Duplicate email or booking already cancelled |
| `500` | Unexpected server or database failure |

## Interview video

The unlisted YouTube link for the interview video will be added here before final submission. The video will answer two questions from the assignment's technical interview section.
