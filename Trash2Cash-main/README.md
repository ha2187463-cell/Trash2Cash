# Trash2Cash

Trash2Cash is a premium full-stack recycling service platform. Users can register, submit recyclable waste bags, schedule pickups, track pickup status, earn points, view rewards, and manage their profile. Admins control plans, pricing, categories, service areas, trucks, bookings, users, notifications, rewards rules, and analytics from a database-driven dashboard.

## Tech Stack

- Frontend: React + Vite
- Backend: Node.js + Express
- Database: SQL Server
- Auth: JWT + bcrypt password hashing

## Project Structure

```text
backend/
  src/
    config/
    controllers/
    database/
    middleware/
    routes/
    services/
    utils/
frontend/
  src/
    api/
    components/
    context/
    pages/
```

## Setup

1. Install dependencies:

```bash
npm run install:all
```

2. Create the database in SQL Server, then run:

```text
backend/src/database/schema.sql
backend/src/database/seed.sql
```

3. Configure backend environment:

```bash
copy backend\.env.example backend\.env
```

Update the SQL Server credentials in `backend/.env`.

4. Start both apps:

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api`

## Default Accounts

Seeded admin:

- Email: `admin@trash2cash.local`
- Password: `Admin@12345`

Seeded user:

- Email: `maya@trash2cash.local`
- Password: `User@12345`

## Database-Driven Rules

Core business values are stored in `System_Settings`, including:

- minimum bag weight
- bonus points for multiple categories
- weekly consistency bonus
- ideal weight bonus
- ideal weight target and tolerance

Plans, plan limits, prices, category point rates, active service areas, trucks, and assignments are all editable through admin APIs and the admin dashboard.

## API Highlights

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/plans`
- `GET /api/categories`
- `POST /api/bags`
- `POST /api/bookings`
- `GET /api/bookings/track/:id`
- `GET /api/admin/overview`
- `PUT /api/admin/settings`
- `POST /api/admin/notifications`

## Notes

- Run SQL scripts in order: schema first, seed second.
- SQL Server must allow TCP connections.
- Set a strong `JWT_SECRET` before production use.
