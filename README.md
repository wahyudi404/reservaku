# Reservaku

Online booking for service businesses: customers book appointments on the
business's own website, and the owner manages services, staff schedules,
and bookings from one admin area.

![Reservaku customer home page](docs/screenshots/home.png)

## Features

- **Customer booking** — pick a service, a staff member or anyone
  available, a date, and a free time slot, then get a booking code. No
  account needed, payment at the venue.
- **My Bookings** — customers view, reschedule, or cancel with their
  booking code and WhatsApp number.
- **Smart slots** — available times follow opening hours, staff working
  hours and days off, service duration, and buffer time, so two customers
  cannot book the same staff member at the same time.
- **Owner admin** — dashboard, daily and weekly calendar, bookings with
  search and filters, manual bookings, services, staff, customers, and
  reports with CSV download.
- **Your business identity** — business name, logo initials, description,
  address, WhatsApp number, cover photo, and opening hours are editable in
  Settings and update the customer site right away.
- **Dark mode** — light and dark themes, remembered on your device.

## Screenshots

| Services | Booking |
| --- | --- |
| ![Reservaku services page](docs/screenshots/services.png) | ![Reservaku booking flow](docs/screenshots/booking.png) |
| **My Bookings** | **Admin login** |
| ![Reservaku my bookings lookup](docs/screenshots/my-bookings.png) | ![Reservaku admin login](docs/screenshots/login.png) |
| **Dashboard** | **Calendar** |
| ![Reservaku admin dashboard](docs/screenshots/dashboard.png) | ![Reservaku admin calendar](docs/screenshots/calendar.png) |
| **Bookings** | **Settings** |
| ![Reservaku admin bookings](docs/screenshots/bookings.png) | ![Reservaku admin settings](docs/screenshots/settings.png) |
| **Dark mode** | |
| ![Reservaku home page in dark mode](docs/screenshots/dark.png) | |

## Tech stack

- **TypeScript** everywhere
- **Next.js** (App Router) for the frontend and API routes in one repo
- **Tailwind CSS** for styling
- **PostgreSQL + Prisma** for the database and schema
- **Docker Compose** to run everything locally with one command
- **Vitest** for tests, **GitHub Actions** for CI

## Run locally

### With Docker (recommended)

```bash
git clone https://github.com/wahyudi404/reservaku.git
cd reservaku
docker compose up --build
```

Migrations and the initial setup run automatically when the app container
starts. Open <http://localhost:3000>.

### Manually

You need Node.js 20+ and a PostgreSQL database.

```bash
git clone https://github.com/wahyudi404/reservaku.git
cd reservaku
cp .env.example .env   # adjust DATABASE_URL if needed
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Open <http://localhost:3000>.

### Admin login

The owner signs in at <http://localhost:3000/admin>:

- Username `admin`
- Password `admin`

Change the password in **Settings → Admin Account** after your first
sign-in, then set your business name, services, and staff so customers can
start booking.

## Production

Build and run the production server against your PostgreSQL database:

```bash
npm run build
npm run db:deploy
npm run db:seed
npm start
```

Set `DATABASE_URL` to your production database and `TZ` to your business
timezone (for example `Asia/Jakarta`) so opening hours and slot times
match local time.

## Tests

```bash
npm test
```

Slot-generation tests run anywhere. Booking integration tests need a
throwaway PostgreSQL database:

```bash
RUN_DB_TESTS=1 DATABASE_URL="postgresql://reservaku:reservaku@localhost:5432/reservaku" npm test
```

## License

MIT. Service photos in the screenshots are from
[Unsplash](https://unsplash.com).
