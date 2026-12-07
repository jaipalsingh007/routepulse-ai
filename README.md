# RoutePulse AI — Smart Last-Mile Delivery Route Optimization System

A full-stack, traffic-aware last-mile logistics optimization and fleet orchestration platform built with **Next.js 16 (App Router, TypeScript, Tailwind CSS)**, **PostgreSQL + Prisma ORM**, **MapLibre / Mapbox / Google Maps Hybrid Mapping**, and a custom **A\* Shortest-Path + Multi-Vehicle Capacitated VRP** engine.

---

## Key Features & Competitive Differentiators
1. **3-Mode Pareto Route Comparator (`/planner`)**: Simultaneously computes and compares **Fastest Time**, **Eco & Lowest Fuel**, and **Priority SLA Shield** routes side-by-side, plus custom Speed/Fuel/SLA sliders.
2. **Interactive Traffic & Road-Closure Disruption Simulator (`/planner` & `/driver`)**: Inject real Bengaluru bottlenecks (e.g., *Silk Board Flyover Gridlock*, *ORR Bellandur Waterlogging Closure*) or click any road corridor on the map to watch **A\*** immediately recompute detours and ETAs.
3. **Fuel & Carbon Arbitrage Module (`/fleet`)**: Realistic unit economics across Bikes, Tata Ace EV, Mahindra Bolero Pick-Up, and Eicher Pro trucks with traffic-adjusted fuel burn and CO₂ tracking.
4. **Driver Execution & POD Console (`/driver`)**: Mobile-friendly route view, Google Maps navigation links, `In Transit / Completed / Failed` updates with Proof-of-Delivery notes, and live incident broadcasting.
5. **Public Customer Live Tracker (`/track/[code]`)**: Shareable zero-login shipment tracking timeline (`RP-1001`..`RP-1008`) showing ETA, assigned vehicle, and active traffic detour protection.
6. **AI Dispatch Co-Pilot (`/dashboard`)**: Uses Google Gemini (`@google/genai`) when `GEMINI_API_KEY` is provided, with a built-in deterministic logistics analyzer fallback.
7. **Strict RBAC Security (`/login`, `/admin`)**: Signed `HttpOnly` JWT cookies (`jose`), `bcryptjs` password hashing, Zod validation, and role isolation (`ADMIN`, `FLEET_MANAGER`, `DRIVER`).

---

## 8 Interconnected Pages
- `/login` — Role-based login + 1-click evaluator demo access
- `/dashboard` — Fleet Command Center (6 KPIs, live map, traffic alerts, AI Co-Pilot)
- `/planner` — CSV/manual stop upload, 3-mode Pareto comparator, disruption simulator
- `/fleet` — Vehicle specs, fuel vs. distance comparator, driver assignment
- `/driver` — Driver execution panel, POD updates, incident reporting
- `/analytics` — Planned vs. actual charts (Recharts), ESG CO₂ metrics, CSV export
- `/admin` — User provisioning, batch registry, chronological security audit log
- `/track/[code]` — Public customer live-tracking portal

---

## Demo Credentials (Password: `RoutePulse@2026`)
| Role | Email | Capabilities |
| :--- | :--- | :--- |
| **Admin** | `admin@routepulse.in` | Full platform, user provisioning, audit trail |
| **Fleet Manager** | `dispatcher@routepulse.in` | Route planning, Pareto dispatch, fleet & analytics |
| **Driver** | `driver.karthik@routepulse.in` | Driver route execution, POD, road incident reporting |

---

## Local Setup & Commands
```bash
# 1. Install dependencies
npm install --legacy-peer-deps

# 2. Configure environment (optional for local demo — in-memory Bengaluru seed runs automatically)
cp .env.example .env.local

# 3. Generate Prisma client (and push schema if DATABASE_URL is configured)
npx prisma generate
# npx prisma db push && npm run db:seed

# 4. Run unit & algorithm tests
npm test

# 5. Start development server
npm run dev
```

Sample CSV for batch upload testing: `public/samples/bengaluru-deliveries.csv`.

---

## Deploying Live on Vercel
1. Push the `routepulse-ai` directory to GitHub (or deploy directly via Vercel CLI).
2. Add a PostgreSQL database integration (e.g., **Neon** or **Vercel Postgres**) in the Vercel project settings, which auto-provisions `DATABASE_URL`.
3. Set `AUTH_SECRET` (a 32+ character random secret) and optionally `GEMINI_API_KEY`, `NEXT_PUBLIC_MAPBOX_TOKEN`, or `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`.
4. Deploy with `vercel --prod` and run `npx prisma db push && npm run db:seed` against your production DB.
