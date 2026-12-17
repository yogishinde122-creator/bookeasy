# BookEasy

Online booking for local businesses (salons, classes, clinics, cake shops). Customers pick a service and a time on a mobile-friendly page; the owner confirms or cancels from a dashboard.

**Live demo:** (https://bookeasy-liard-seven.vercel.app)(public demo shop at `/b/glow-salon`)

## Features

- **Customer booking page** at `/b/<shop-name>`: choose service, date and a free time, enter name and mobile number.
- **No double bookings.** Free times are computed on the server, and PostgreSQL itself refuses overlapping bookings with an exclusion constraint, so two people tapping the same slot at the same moment cannot both win.
- **Owner dashboard** (email + password login): confirm, cancel or complete bookings, add or hide services, set opening hours, slot length and working days.
- **One shop per owner, isolated data.** Every dashboard query is scoped to the logged-in owner's shop.
- **Abuse limits:** a hidden bot-trap field, and at most 3 upcoming open bookings per phone number per shop.
- **Reusable for clients:** each new shop gets its own public link, so the same app can serve many businesses.

## Tech stack

Next.js (App Router, Server Actions) · TypeScript · Tailwind CSS · PostgreSQL on Neon · Drizzle ORM · Better Auth · Zod · Vitest · GitHub Actions · Vercel

## How it works

```
Browser ──► Next.js server actions ──► booking logic (src/lib) ──► PostgreSQL
                                        │                            └─ EXCLUDE USING gist (no overlapping bookings)
                                        └─ re-checks the chosen time on the server (never trusts the browser)
```

- `src/lib/slots.ts`: pure slot logic (opening hours, working days, durations, past times). All times are India time (IST).
- `src/lib/bookings.ts`: create booking, available slots, status changes (`pending → confirmed → completed`, or `cancelled`).
- `drizzle/`: SQL migrations, including the no-overlap constraint.
- `src/app/dashboard/`: owner pages. `src/app/b/[slug]/`: public booking pages.

## Run locally

1. Create a free Postgres database on [Neon](https://neon.tech) and copy its connection string.
2. Install and configure:

```bash
npm install
cp .env.example .env.local   # fill in DATABASE_URL and BETTER_AUTH_SECRET
npm run db:migrate           # creates the tables
npm run db:seed              # creates the demo shop at /b/glow-salon
npm run dev                  # http://localhost:3000
```

## Deploy (Vercel)

Import the repo in Vercel and add three environment variables: `DATABASE_URL`, `BETTER_AUTH_SECRET` (a random 32+ character string) and `BETTER_AUTH_URL` (your Vercel URL). Run `npm run db:migrate` and `npm run db:seed` once against the production database.

## Tests

```bash
npm test          # slot logic, booking rules, no-overlap constraint, owner login
npm run lint
npm run typecheck
```

The tests run on an in-memory PostgreSQL (PGlite) with the real migrations, so the database constraint is tested for real. GitHub Actions runs lint, typecheck, tests and a production build on every push.

## Limitations

- One booking at a time per shop (a single staff member or room). Multi-staff calendars are not built.
- Times are India time only.
- No SMS, WhatsApp or email notifications yet. The owner sees new bookings in the dashboard.
- No online payment.
- Customers cannot cancel on their own; the confirmation page shows the shop's phone number.

## Ideas for next steps

- WhatsApp/SMS alert to the owner on a new booking.
- Staff members with separate calendars.
- Customer self-service cancel link.

Built by Yogesh Shinde.
