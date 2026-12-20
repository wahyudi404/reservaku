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
- **Accounts & security** — username and password sign-in for the owner.
  Permissions are enforced on the server.
- **Dark mode** — light and dark themes, remembered on your device.

## Screenshots

<table>
  <tr>
    <th width="50%">Home</th>
    <th width="50%">Services</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/home.png" alt="Reservaku customer home page" width="100%"></td>
    <td><img src="docs/screenshots/services.png" alt="Reservaku services page" width="100%"></td>
  </tr>
  <tr>
    <th width="50%">Booking</th>
    <th width="50%">My Bookings</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/booking.png" alt="Reservaku booking flow" width="100%"></td>
    <td><img src="docs/screenshots/my-bookings.png" alt="Reservaku my bookings lookup" width="100%"></td>
  </tr>
  <tr>
    <th width="50%">Dashboard</th>
    <th width="50%">Calendar</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/dashboard.png" alt="Reservaku admin dashboard" width="100%"></td>
    <td><img src="docs/screenshots/calendar.png" alt="Reservaku admin calendar" width="100%"></td>
  </tr>
  <tr>
    <th width="50%">Bookings</th>
    <th width="50%">Settings</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/bookings.png" alt="Reservaku admin bookings" width="100%"></td>
    <td><img src="docs/screenshots/settings.png" alt="Reservaku admin settings" width="100%"></td>
  </tr>
  <tr>
    <th width="50%">Sign in</th>
    <th width="50%">Dark mode</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/login.png" alt="Reservaku admin sign-in screen" width="100%"></td>
    <td><img src="docs/screenshots/dark.png" alt="Reservaku home page in dark mode" width="100%"></td>
  </tr>
</table>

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

Open <http://localhost:3000>. The owner signs in at
<http://localhost:3000/admin> with the seeded admin account:

- Username: `admin`
- Password: `admin`

Change the admin password in Settings after the first sign in, then set
your business name, services, and staff so customers can start booking.

## Production

Build and run the production server against your PostgreSQL database:

```bash
npm run build
npm run db:deploy
npm run db:seed
npm start
```

The included `Dockerfile` does the same in a container and applies
migrations on start. Serve the app over HTTPS in production so session
cookies stay secure.

## Environment variables

| Variable        | Required | Description                                        |
| --------------- | -------- | -------------------------------------------------- |
| `DATABASE_URL`  | Yes      | PostgreSQL connection string used by Prisma.       |
| `TZ`            | No       | Business timezone for opening hours and slot times. |
| `POSTGRES_*`    | No       | Docker Compose database name/user/password/port.   |
| `APP_PORT`      | No       | Host port for the app in Docker Compose (default 3000). |

See [`.env.example`](.env.example). Never commit a real `.env` file.

## Scripts

| Script              | What it does                            |
| ------------------- | --------------------------------------- |
| `npm run dev`       | Start the development server            |
| `npm run build`     | Build for production                    |
| `npm start`         | Start the production server             |
| `npm run lint`      | Lint with ESLint                        |
| `npm run typecheck` | Type-check with TypeScript              |
| `npm test`          | Run the Vitest suite                    |
| `npm run db:migrate` | Create/apply migrations in development |
| `npm run db:deploy` | Apply migrations in production          |
| `npm run db:seed`   | Seed the initial setup and admin account |
| `npm run db:studio` | Open Prisma Studio                      |

## Project structure

```text
reservaku/
├── src/
│   ├── app/            # pages and API routes (App Router)
│   ├── components/     # UI components
│   └── lib/            # auth, bookings, slots, settings, db
├── prisma/             # schema.prisma + migrations
├── tests/              # Vitest unit and integration tests
├── docs/screenshots/   # README screenshots
├── docker-compose.yml
├── Dockerfile
└── .github/workflows/  # CI: lint, typecheck, test, build
```

## Testing

```bash
npm test
```

The slot-generation tests run anywhere. The booking integration tests
need a throwaway PostgreSQL database and run in CI on every push.

## License

[MIT](LICENSE) © Wahyudi. Service photos in the screenshots are from
[Unsplash](https://unsplash.com).
