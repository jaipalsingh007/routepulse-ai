# Detailed Project Report — RoutePulse AI
## Smart Last-Mile Delivery Route Optimization & Fleet Orchestration Platform

| Project Metadata | Details |
| :--- | :--- |
| **Project Title** | RoutePulse AI — Smart Last-Mile Delivery Route Optimization System |
| **Collaborating Organization** | Unified Mentor |
| **Domain** | Logistics Technology · Algorithmic Route Optimization · Full-Stack SaaS |
| **Live Production URL** | https://routepulse-ai.vercel.app |
| **Public Interactive Report** | https://routepulse-ai.vercel.app/report |
| **Target Metro Network** | Bengaluru Urban Logistics Network (28 Hubs/Junctions, 46 Arterial Corridors) |
| **Primary Stack** | Next.js 16 (App Router, React 19, TypeScript), Tailwind CSS v4, PostgreSQL + Prisma ORM, MapLibre/Mapbox/Google Maps Hybrid Engine, Recharts, Zod, Jose JWT, Google Gemini API |

---

## 1. Executive Summary
Last-mile delivery accounts for over **40–53% of total supply chain shipping costs** and represents the highest source of delivery delays, fuel wastage, and customer dissatisfaction. Conventional dispatch workflows rely on static maps, spreadsheets, and manual stop ordering, making fleets fragile against urban congestion, road closures, and mixed-vehicle capacity limits.

**RoutePulse AI** is a secure, full-stack, traffic-aware route optimization and fleet management web application designed to automate multi-stop, multi-vehicle delivery planning in real time. Built end-to-end across **9 interconnected routes** (8 operational views plus a public customer live-tracking portal and interactive report), RoutePulse AI combines a custom **A\* / Dijkstra shortest-path solver**, a **capacitated 2-opt Vehicle Routing Problem (VRP) optimizer**, and a **traffic-adjusted fuel & carbon calculator** into a single high-contrast logistics command center.

To stand out above industry benchmarks (**Google Maps**, **Onfleet**, and **Routific**), RoutePulse AI introduces a **Triple Differentiator Suite**:
1. **3-Mode Pareto Route Comparator**: Simultaneously calculates and displays **Fastest Time**, **Eco & Lowest Fuel**, and **Priority SLA Shield** plans side-by-side—plus custom Speed/Fuel/SLA weighting sliders.
2. **Interactive Traffic & Road-Closure Disruption Simulator**: Enables dispatchers and drivers to inject live corridor slowdowns or closures (e.g., *Silk Board Flyover Gridlock*, *Outer Ring Rd Bellandur Waterlogging Closure*) directly on the map and watch A\* dynamically recompute detours and ETAs in milliseconds.
3. **Public Live Customer Tracker & AI Dispatch Co-Pilot**: Provides zero-login customer tracking links (`/track/[code]`) with active detour protection badges alongside a built-in AI Co-Pilot powered by Google Gemini (with a deterministic fleet telemetry fallback).

---

## 2. Problem Statement & Industry Benchmarking

### 2.1 Core Logistics Challenges Addressed
- **Inefficient Route Sequencing:** Manual ordering creates overlapping "spaghetti routes" and unnecessary mileage.
- **Traffic-Related Delays:** Static routing cannot adapt dynamically to rush-hour bottlenecks, monsoon waterlogging, or sudden lane closures.
- **Rising Fuel & Carbon Expenses:** Lack of vehicle-specific mileage and fuel tariff modeling leads to heavy diesel trucks running short, light-parcel inner-city drops.
- **Fragmented Fleet–Driver Coordination:** Dispatchers lack live stop status, Proof of Delivery (POD), and real-time driver road-incident feedback.
- **Limited Performance Visibility:** Fleets cannot compare planned vs. actual distance, fuel cost per delivery, or vehicle utilization over time.

### 2.2 Competitive Benchmark Analysis
| Capability | Google Maps | Onfleet | Routific | **RoutePulse AI** |
| :--- | :---: | :---: | :---: | :---: |
| Multi-vehicle capacity & time-window VRP | No | Yes | Yes | **Yes (A\* + 2-opt VRP)** |
| **3-Mode Pareto Trade-Off Comparison** | No | No | No | **Yes (Fastest / Eco / SLA + Sliders)** |
| **Interactive Road-Closure Reroute Simulator** | Static alerts | No | No | **Yes (Map-click + Presets)** |
| **Per-Vehicle Fuel (L/kWh), INR & CO₂ Model** | No | Limited | No | **Yes (Bike / EV / Pickup / Truck)** |
| **Zero-Login Public Customer Live Tracker** | Share link | Yes | Yes | **Yes + Detour Shield Explainer** |
| **Built-In AI Dispatch Co-Pilot** | No | Enterprise add-on | Beta MCP | **Yes (Gemini + Heuristic Fallback)** |

---

## 3. Objectives & Product Scope

### 3.1 Primary Objectives
- Compute optimized multi-stop, multi-vehicle routes in **<10 seconds** (achieved **<50 ms** for 10-stop Bengaluru waves).
- Reduce total travel distance, INR fuel expenditure, and CO₂ emissions through EV/Bike-aware assignment.
- Protect on-time SLA rates for `URGENT` deliveries within strict customer time windows.
- Enable traffic-aware dynamic rerouting on congestion spikes and road closures.
- Deliver actionable planned-vs-actual and ESG analytics with CSV report export.

### 3.2 Scope Boundaries (Phase 1)
- **In Scope:** Route planning dashboard, manual & CSV stop upload, multi-vehicle capacitated optimization, traffic-aware routing & disruption simulation, fuel & CO₂ estimation, role-based driver execution panel, real-time monitoring, public customer tracking, analytics & admin console.
- **Out of Scope:** Autonomous vehicle control, drone delivery, proprietary GPS hardware manufacturing, and cross-border customs compliance.

---

## 4. System Architecture & Technology Stack

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                  Next.js 16 App Router Frontend (React 19)                   │
│  /login  /dashboard  /planner  /fleet  /driver  /analytics  /admin  /track   │
└───────────────────────────────────────┬──────────────────────────────────────┘
                                        │
┌───────────────────────────────────────▼──────────────────────────────────────┐
│                  Security & Request Boundary (src/proxy.ts)                  │
│   Signed HS256 JWT (jose) · HttpOnly Cookie · bcryptjs · Zod · RBAC Guards   │
└───────────────────────────────────────┬──────────────────────────────────────┘
                                        │
┌───────────────────────────────────────▼──────────────────────────────────────┐
│               Next.js Route Handlers (/api/*) + @vercel/functions            │
│  /api/routes/optimize · /api/routes/dispatch · /api/disruptions · /api/fleet │
│  /api/driver/stops · /api/analytics · /api/admin · /api/copilot · /api/track │
└──────────────────┬───────────────────────────────────────┬───────────────────┘
                   │                                       │
┌──────────────────▼────────────────────┐  ┌───────────────▼───────────────────┐
│  Algorithmic Routing & Fuel Engine    │  │  Persistence & Telemetry Layer    │
│  • Bengaluru Weighted Road Graph      │  │  • PostgreSQL + Prisma ORM Schema │
│  • Closure-Aware A* / Dijkstra Solver │  │  • Automatic Seeded Demo Fallback │
│  • Capacitated 2-Opt Multi-Stop VRP   │  │  • @vercel/functions metric()     │
│  • Traffic-Adjusted Fuel & CO2 Model  │  │  • Chronological Audit Log        │
└───────────────────────────────────────┘  └───────────────────────────────────┘
```

### Technology Stack Justification
- **Frontend:** Next.js 16 (App Router, TypeScript), React 19, Tailwind CSS v4, Lucide Icons, Recharts, PapaParse (CSV parsing).
- **Mapping Layer:** Hybrid Map Engine supporting Google Maps JS API (`NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`) and Mapbox GL (`NEXT_PUBLIC_MAPBOX_TOKEN`), with a zero-watermark **MapLibre GL + Carto/OSM** road network overlay by default so evaluators always experience a working interactive map.
- **Backend & APIs:** Modular Next.js Route Handlers with strict Zod v4 payload validation and `@vercel/functions` custom observability metrics (`routes.optimize`, `routes.reroute`, `routes.dispatch`, `auth.login`, `driver.stop_update`, `copilot.query`).
- **Database:** PostgreSQL schema modeled with Prisma ORM (`User`, `Vehicle`, `DeliveryBatch`, `DeliveryStop`, `PlannedRoute`, `RoadDisruption`, `AuditEvent`) plus a resilient seeded Bengaluru repository fallback when `DATABASE_URL` is not attached.
- **Deployment:** Vercel Production (`https://routepulse-ai.vercel.app`) with automated Prisma client generation and strict HTTP security headers.

---

## 5. Algorithmic Design

### 5.1 Weighted Bengaluru Arterial Graph (`src/lib/routing/bengaluru-graph.ts`)
Models **28 real Bengaluru nodes** (Koramangala Fulfillment Hub, Whitefield ITPL, Electronic City, Hebbal, Indiranagar, MG Road, Silk Board, HSR Layout, Bellandur, Marathahalli, KR Puram, Jayanagar, JP Nagar, Yeshwanthpur, Peenya, Yelahanka, etc.) connected by **46 bidirectional arterial segments** storing exact distance (km), posted speed limit (km/h), and baseline congestion factors.

### 5.2 Multi-Objective A\* & Dijkstra Solver (`src/lib/routing/astar.ts`)
Between any two GPS stops, coordinates snap to the nearest road node with a curvature-adjusted last-hundred-meter leg (`1.22x` Haversine). Edge traversal skips any segment marked `CLOSED` and minimizes:

$$\text{EdgeCost}(e) = w_{\text{time}} \cdot T(e) + w_{\text{fuel}} \cdot C_{\text{fuel}}(e) + w_{\text{risk}} \cdot R_{\text{congestion}}(e)$$

- Bikes receive an urban lane-filtering advantage (`0.85x` congestion impact), while heavy trucks carry a congestion penalty (`1.14x`).
- Admissible Haversine time/fuel heuristic guarantees fast optimal convergence (and switches cleanly to pure Dijkstra when `useDijkstra: true`).

### 5.3 Capacitated Multi-Vehicle VRP + 2-Opt (`src/lib/routing/vrp.ts`)
1. Orders candidate stops by priority (`URGENT` first) and closing time window.
2. Assigns each stop to the best available vehicle obeying `totalLoadKg + stop.weightKg <= vehicle.capacityKg`, factoring mode suitability (EV Vans and Bikes favored in `ECO_FUEL`).
3. Applies **2-opt local search** per vehicle to eliminate crossing legs while preserving urgent SLA ordering.
4. Evaluates exact road geometry, ETAs, traffic factors, fuel units, INR costs, and CO₂ output for all **3 Pareto modes** simultaneously.

### 5.4 Traffic-Adjusted Fuel & CO₂ Model (`src/lib/routing/fuel.ts`)
Models stop-and-go efficiency loss accurately across fuel types:
- Internal combustion vehicles (`PETROL`, `DIESEL`, `CNG`) incur a `0.28` congestion burn penalty weight.
- Electric vehicles (`ELECTRIC`) incur a reduced `0.12` penalty weight due to regenerative braking.

---

## 6. Realistic Domain Dataset (Bengaluru Metro)
- **Vehicles:**
  - `KA-01-RP-104` — TVS Cargo Express Bike (`BIKE`, Petrol, 45 km/L, 35 kg capacity, ₹102.86/L)
  - `KA-01-RP-208` — Tata Ace EV (`EV_VAN`, Electric, 5.2 km/kWh, 600 kg capacity, ₹8.50/kWh)
  - `KA-03-RP-312` — Mahindra Bolero Pik-Up (`PICKUP_VAN`, Diesel, 13.5 km/L, 1,250 kg capacity, ₹88.94/L)
  - `KA-05-RP-419` — Eicher Pro 2049 (`LIGHT_TRUCK`, Diesel, 9.2 km/L, 2,400 kg capacity, ₹88.94/L)
- **Sample CSV Batch:** `public/samples/bengaluru-deliveries.csv` containing 10 realistic Bengaluru deliveries across Indiranagar, Whitefield, HSR Layout, Electronic City, Jayanagar, Bellandur, MG Road, Hebbal, JP Nagar, and Yeshwanthpur.

---

## 7. Security & Role-Based Access Control (RBAC)
- **Authentication:** `bcryptjs` password verification + HS256 JWT (`jose`) stored in `HttpOnly`, `SameSite=Lax`, HTTPS-aware `Secure` cookies (`routepulse_session`).
- **Role Isolation (`ADMIN`, `FLEET_MANAGER`, `DRIVER`):**
  - Enforced both at the Next.js 16 request boundary (`src/proxy.ts`) and inside every Server Component and API Route Handler (`hasRequiredRole`).
  - `DRIVER` accounts are strictly restricted to `/driver` and `/api/driver/stops` and receive HTTP `403 Forbidden` on fleet/admin/planner APIs.
  - Only `ADMIN` can provision or suspend user accounts (`POST/PATCH /api/admin`).
- **Input Validation & HTTP Hardening:** Strict Zod schema validation on every mutating endpoint; response headers include `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.

---

## 8. Functional Pages & User Flows
1. **`/login` — Authentication & Demo Access:** Work email/password sign-in, 1-click Demo Role cards (`Fleet Manager`, `Admin`, `Driver`), and zero-login customer tracking lookup.
2. **`/dashboard` — Fleet Command Center:** 6 real-time KPI cards, live Bengaluru fleet map with vehicle filters, active disruption toggles, route breakdown table, audit feed, and AI Dispatch Co-Pilot.
3. **`/planner` — Smart Route Planner & Pareto Simulator:** Manual stop entry, CSV upload + sample loader, vehicle selector, custom Speed/Fuel/SLA sliders, 3-mode Pareto comparison cards, interactive click-to-disrupt map + preset scenarios, and 1-click Dispatch.
4. **`/fleet` — Vehicle & Fuel Cost Module:** Interactive distance & traffic sliders comparing INR cost/km and kg CO₂ across all fleet vehicles, driver assignment, status control, and new vehicle registration.
5. **`/driver` — Driver Execution & Navigation Panel:** Sequenced stop list, Google Maps turn-by-turn deep links, `In Transit` / `Completed (POD)` / `Failed` controls, and live road-incident broadcaster that triggers A\* rerouting.
6. **`/analytics` — Performance & ESG Analytics:** Recharts Planned vs. Actual distance bar chart, Fuel Cost vs. Static Baseline line chart, per-vehicle utilization table, and downloadable CSV report.
7. **`/admin` — Admin Control & Audit Log:** User role provisioning, account status toggles, managed delivery batches, storage mode indicator, and chronological audit log.
8. **`/track/[code]` — Public Customer Live Tracking:** Zero-login shipment status timeline (`RP-1001`..`RP-1008`), live ETA, vehicle/driver card, POD confirmation, and dynamic traffic detour badge.
9. **`/report` — Public Detailed Project Report:** Formatted web report with 1-click PDF download.

---

## 9. Testing & Verification Results

| Verification Layer | Command / Scope | Observed Result |
| :--- | :--- | :--- |
| **Algorithm & Auth Unit Tests** | `npm test` (`vitest run`) | **4/4 Passed** (A\* closure detour, 3-mode Pareto VRP speed & capacity, EV vs. diesel fuel accuracy, JWT & RBAC verification) |
| **Static Lint Analysis** | `npm run lint` (`eslint`) | **Passed (0 errors)** |
| **TypeScript & Prod Build** | `npm run build` (`prisma generate && next build`) | **Passed (0 errors, all routes compiled)** |
| **Local Production E2E Suite** | Live HTTP cookie suite against `next start` | **Passed:** All pages `200`, anon `/api/dashboard` `401`, Driver `/api/fleet` `403`, Manager user-creation `403`, Admin user-creation `201`, Optimize/Disrupt/Dispatch/Co-Pilot `200`/`201` |
| **Live Cloud Verification** | `https://routepulse-ai.vercel.app` | **HTTP 200 OK** on `/api/health`, `/login`, `/track/RP-1001`, and `/report` with all security headers verified |

---

## 10. Demo Credentials for Evaluators
- **Password (all demo accounts):** `RoutePulse@2026`
- **Fleet Manager:** `dispatcher@routepulse.in`
- **System Admin:** `admin@routepulse.in`
- **Driver:** `driver.karthik@routepulse.in`
- **Public Tracking Links (No Login):** `https://routepulse-ai.vercel.app/track/RP-1001` through `RP-1008`

---

## 11. Expected Business Impact & Future Enhancements
### Expected Impact
- **25–42% reduction in fuel cost per delivery** by prioritizing Tata Ace EV & Cargo Bikes on urban corridors and avoiding high-idling congestion zones.
- **Higher on-time SLA compliance** through urgent-first time-window sequencing and immediate A\* rerouting on disruptions.
- **Reduced carbon footprint** with transparent per-route ESG CO₂ reporting.

### Future Roadmap (Phase 2)
- Real-time WebSocket GPS telemetry streaming from driver mobile devices.
- AI-based historical demand forecasting & shift pre-staging.
- Automated e-commerce webhooks (Shopify, WooCommerce, ONDC) and predictive EV battery/maintenance scheduling.
