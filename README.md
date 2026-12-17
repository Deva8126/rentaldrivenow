# DriveNow Rentals — Gurugram Car Rental Portal

A complete self-drive and peer-to-peer car rental platform separated into two standalone apps:

- **`client/`** — Next.js 16 (App Router) + React 19 + Tailwind CSS v4 + Framer Motion frontend
- **`server/`** — Express.js + TypeScript + MongoDB + Razorpay + Stripe backend API
- **`supabase/`** — Optional PostgreSQL schema (`schema.sql`) and seed data (`seed.sql`)

---

## Project Structure

```text
drivenow-rentals/
├── client/                  # Next.js 16 Frontend (Port 3000)
│   ├── public/              # Static assets
│   ├── src/
│   │   ├── app/             # Pages: /, /cars, /cars/[id], /book/[id], /bookings, /owner, /admin, /auth
│   │   ├── components/      # DriveNowProvider, Navbar, Footer, CarCard, BookingCalendar
│   │   ├── data/            # Seed data fallback (12 Gurugram vehicles)
│   │   ├── lib/             # api.ts, pricing.ts, supabase/client.ts, supabase/storage.ts
│   │   ├── types/           # TypeScript interfaces
│   │   └── proxy.ts         # Next.js 16 proxy middleware
│   ├── .env.example
│   └── package.json
├── server/                  # Express.js Backend API (Port 5000)
│   ├── src/
│   │   ├── config/          # mongodb.ts (connection pool, indexes, auto-seed)
│   │   ├── data/            # mockData.ts (MongoDB initial seed dataset)
│   │   ├── routes/          # health, bootstrap, auth, cars, bookings, users, reviews, payments
│   │   ├── types/           # Shared domain types
│   │   └── index.ts         # Express server entry point
│   ├── .env.example
│   └── package.json
└── supabase/                # Optional Supabase PostgreSQL schema & seed scripts
```

---

## Running Locally (2 Terminals)

### 1. Start the Express Backend (`server/`)

```powershell
cd server
copy .env.example .env
# Optional: Add MONGODB_URI, RAZORPAY_KEY_SECRET, STRIPE_SECRET_KEY in server/.env
npm install
npm run dev
```

Express API runs at `http://localhost:5000` (health check: `GET http://localhost:5000/api/health/db`).

### 2. Start the Next.js Frontend (`client/`)

```powershell
cd client
copy .env.example .env.local
# NEXT_PUBLIC_API_URL=http://localhost:5000
npm install
npm run dev
```

Frontend runs at `http://localhost:3000`.

---

## Deployment

- **Deploy `server/`** on Render, Railway, or Fly.io (`npm install && npm run build`, start with `npm start`, set `PORT`, `CLIENT_URL`, `MONGODB_URI`, `MONGODB_DB`, Razorpay/Stripe secrets).
- **Deploy `client/`** on Vercel (set **Root Directory** to `client`, add `NEXT_PUBLIC_API_URL` pointing to your deployed Express server URL, plus any optional `NEXT_PUBLIC_SUPABASE_*` keys).
