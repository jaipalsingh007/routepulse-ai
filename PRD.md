# Product Requirements Document (PRD) — RoutePulse AI

## 1. Executive Summary
**Product Name:** RoutePulse AI  
**Collaborating Organization:** Unified Mentor  
**Problem Domain:** Last-Mile Delivery Route Optimization & Fleet Orchestration (Bengaluru Metro Network)  

Last-mile delivery is the most cost-intensive and delay-prone phase of modern logistics. Traditional static-map dispatch causes high fuel expenses, wasted vehicle capacity, missed delivery windows, and fragmented communication between fleet managers and drivers. **RoutePulse AI** solves this with an algorithmic, traffic-aware dispatch platform combining **A\* shortest-path search**, **capacitated multi-stop VRP + 2-opt sequencing**, a **3-mode Pareto Route Comparator**, and an **Interactive Traffic & Road-Closure Disruption Simulator**.

---

## 2. Objectives & Expected Impact
### Primary Objectives
- **Algorithm-Based Route Optimization:** Sequence multi-stop, multi-vehicle deliveries in `<10s` (typically `<50ms`) using A\* + 2-opt local search.
- **Fuel & Distance Reduction:** Compare vehicle fuel economics (Cargo Bike, EV Van, Pickup, Light Truck) and minimize INR cost per stop.
- **On-Time SLA Improvement:** Prioritize `URGENT` deliveries and respect customer time windows.
- **Traffic-Aware Dynamic Recalculation:** Immediately reroute active deliveries when congestion spikes or corridors close.
- **Actionable Fleet Analytics:** Track planned vs. actual distance, completion rates, vehicle utilization, and CO₂ savings.

### Competitive Differentiation vs. Reference Platforms
- **vs. Google Maps:** Adds multi-vehicle capacity splitting, priority windows, and INR fuel/carbon comparisons.
- **vs. Onfleet:** Exposes transparent side-by-side Pareto trade-offs (`Fastest` vs. `Eco/Fuel` vs. `Priority SLA`) and an interactive disruption simulator rather than a black-box solver.
- **vs. Routific:** Adds planned-vs-actual variance analytics, per-vehicle CO₂ accounting, live driver road-incident broadcasting, and a built-in AI Dispatch Co-Pilot.

---

## 3. Product Scope (Phase 1)
### In Scope
- 8 interconnected pages: `/login`, `/dashboard`, `/planner`, `/fleet`, `/driver`, `/analytics`, `/admin`, and public `/track/[code]`.
- Role-Based Access Control (`ADMIN`, `FLEET_MANAGER`, `DRIVER`) backed by signed `HttpOnly` JWT cookies and `bcryptjs` hashing.
- Manual stop entry + CSV batch upload (`papaparse`).
- Hybrid Map Engine (Google Maps / Mapbox GL when keys are configured + zero-watermark MapLibre OSM + Bengaluru arterial graph).
- Fuel & CO₂ optimization module with interactive distance/congestion comparator.
- Driver execution panel with Proof of Delivery (POD) notes, status updates, Google Maps turn-by-turn deep links, and live road incident reporting.

### Out of Scope (Phase 1)
- Autonomous vehicle control, drone dispatch, proprietary GPS hardware manufacturing, and cross-border customs workflows.

---

## 4. Functional & Non-Functional Requirements
| Requirement Area | Implementation |
| :--- | :--- |
| **Route Planning** | Manual + CSV upload, vehicle selection, `URGENT`/`STANDARD` priority, time windows, 3 Pareto modes + custom weight sliders |
| **Traffic & Monitoring** | Weighted 28-node / 46-segment Bengaluru road graph, live disruption presets + click-to-close map corridors, instant A\* rerouting |
| **Fuel Optimization** | Traffic-adjusted burn for `PETROL`, `DIESEL`, `ELECTRIC`, and `CNG`; distance vs. INR cost comparator |
| **Driver Interface** | Route sequence, map view, `PENDING`/`IN_TRANSIT`/`COMPLETED`/`FAILED`, POD notes, incident broadcast |
| **Admin & Analytics** | Batch creation/tracking, user role provisioning, audit logs, Recharts KPI trends, downloadable CSV reports |
| **Performance & Security** | Sub-second batch optimization, Zod payload validation, strict HTTP security headers, RBAC guards on UI & APIs |

---

## 5. Key Performance Indicators (KPIs)
1. **Average Delivery Time (min)**
2. **On-Time Delivery Rate (%)**
3. **Fuel Cost per Delivery (INR)**
4. **Route Efficiency Score (0–100)**
5. **Vehicle Utilization Rate (%)**
6. **Delivery Completion Rate (%)** & **CO₂ Saved (kg)**
