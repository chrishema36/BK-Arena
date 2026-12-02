# BK Arena Kigali — Immersive 3D Venue Experience & Smart Ticketing Platform

A full-stack 3D venue exploration and smart ticketing platform for **BK Arena, Kigali, Rwanda** (*Africa's Events Hub*).

## Architecture Overview

- **Frontend (`apps/web`)**: React 18, Vite, TypeScript, Three.js, React Three Fiber, `@react-three/drei`, GSAP, Framer Motion, Tailwind CSS, Zustand, PWA (`vite-plugin-pwa`), self-hosted `@fontsource/manrope` & `@fontsource/inter`, and `qrcode`.
- **Backend (`apps/api`)**: Node.js, NestJS, Prisma ORM, PostgreSQL 18, JWT + Role-Based Access Control (RBAC), transactional seat reservation holds (10-minute server locks), HMAC-SHA256 QR ticket signing & database verification, demo payment adapters, CSV exports, and immutable audit logging.
- **Shared Packages (`packages/shared`, `packages/database`)**: Normalized PostgreSQL schema (20 models covering Users, Roles, Permissions, Events, Categories, Venues, Configurations, Sections, Rows, Seats, Ticket Categories, Inventory, Reservations, Bookings, Tickets, Payments, Sponsors, Promotions, Notifications, SiteContent, and AuditLogs).

## Architectural & Data Honesty Notes

- **Exterior & Interior 3D Model**: Built from verified BK Arena architectural references (Yazgan Design Architecture's elliptical Imigongo perforated bronze crown, full-height glazed curtain wall, colonnade podium, convex dome roof, two-tier chamfered bowl with blue/gold/emerald seats, VIP gallery, dual horizontal LED ribbons, center-hung 4-sided scoreboard, and exposed space-frame roof trusses).
- **Configurable Provisional Seating**: Section identifiers (`101–122`, `201–222`, `VIP A1–H1`, `Courtside`, `Concert Floor`, `Accessible`) are aligned with observed BK Arena concourse wayfinding signage. Interactive row/seat counts are marked **provisional & configurable** and can be customized via `/admin`.
- **Demonstration Events & Simulated Payments**: Seeded events are clearly tagged **Demonstration Event**. Checkout supports simulated adapters (`MTN Mobile Money`, `Airtel Money`, `Bank Card`, `Bank Transfer`) clearly identified as Demo Mode with no real monetary charge.

## Local Quick Start

1. **Install dependencies**:
   ```bash
   pnpm install
   ```

2. **Start PostgreSQL**:
   - Local Windows PostgreSQL 18 script (port `55432`, configured in `.env.example`):
     ```bash
     pnpm db:start-local
     ```
   - Or via Docker Compose (port `5432`):
     ```bash
     docker compose up -d postgres
     ```

3. **Configure environment & sync database**:
   ```bash
   cp .env.example .env
   pnpm db:generate
   pnpm db:push
   pnpm db:seed
   ```

4. **Run API & Web Dev Servers**:
   ```bash
   pnpm dev
   ```
   - Web app: `http://localhost:5173`
   - API server: `http://localhost:4000/api`
   - Admin Portal: `http://localhost:5173/admin`

## Seeded Demonstration Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| Super Administrator | `superadmin@bkarena.rw` | `BKArena!2026` |
| Event Manager | `events@bkarena.rw` | `Events!2026` |
| Ticketing Manager | `ticketing@bkarena.rw` | `Tickets!2026` |
| Finance Manager | `finance@bkarena.rw` | `Finance!2026` |
| Venue Manager | `venue@bkarena.rw` | `Venue!2026` |
| Gate / Entry Staff | `gate@bkarena.rw` | `Gate!2026` |

## Testing & Verification

```bash
pnpm build
pnpm test
```
