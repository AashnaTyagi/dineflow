<div align="center">

# DineFlow — Smart Restaurant Operations Platform

**A real-time full-stack platform that replaces pen-and-paper ordering between waiters and the kitchen — featuring five role-based dashboards, automated recipe inventory deduction, QR guest ordering with audio narration, light/dark theming, reservations, live analytics, and Excel/PDF/CSV reporting.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-dineflow--one--mu.vercel.app-047857?style=for-the-badge)](https://dineflow-one-mu.vercel.app)
[![API Health](https://img.shields.io/badge/API%20Health-Render%20Live-059669?style=for-the-badge)](https://dineflow-api-bf17.onrender.com/health)
[![GitHub](https://img.shields.io/badge/Repo-AashnaTyagi%2Fdineflow-111816?style=for-the-badge&logo=github)](https://github.com/AashnaTyagi/dineflow)

</div>

---

## Live Links

| Service | URL | Host |
| --- | --- | --- |
| **Web App (Frontend)** | https://dineflow-one-mu.vercel.app | Vercel |
| **REST API + Socket.IO** | https://dineflow-api-bf17.onrender.com | Render (Free Node Web Service) |
| **Health Check** | https://dineflow-api-bf17.onrender.com/health | Render |
| **Public Reservations** | https://dineflow-one-mu.vercel.app/reserve/dineflow-demo-bistro | Vercel |

> **Note:** The backend runs on Render's free tier, so the first request after inactivity may take ~30 seconds to wake up.

---

## Demo Credentials

Try every dashboard instantly using the **one-tap demo login cards** on [`/login`](https://dineflow-one-mu.vercel.app/login).

All demo accounts share the password **`password123`** (restaurant: `DineFlow Demo Bistro` / slug `dineflow-demo-bistro`):

| Role | Email | Dashboard Route |
| --- | --- | --- |
| **Owner** | `owner@dineflow.demo` | `/owner` |
| **Manager** | `manager@dineflow.demo` | `/manager` |
| **Waiter** | `waiter@dineflow.demo` | `/waiter` |
| **Chef (KDS)** | `chef@dineflow.demo` | `/kitchen` |
| **Cashier** | `cashier@dineflow.demo` | `/cashier` |

The seed script populates **10 tables**, **4 categories**, **10 ingredients** (2 intentionally low-stock), **11 menu items with recipes & preparation steps** (including *Butter Chicken* and *Creamy Garlic Pasta*), **14 days of paid orders & bills**, **1 active order**, **1 open service request**, **3 reservations**, and **4 guest reviews**.

---

## Key Features

### Real-Time Operations & Role Dashboards
- **Five RBAC-Protected Dashboards:** Purpose-built workspaces for **Owner** (`/owner`), **Manager** (`/manager`), **Waiter** (`/waiter`), **Chef KDS** (`/kitchen`), and **Cashier** (`/cashier`), sharing a responsive `DashboardShell`.
- **Socket.IO Live Sync:** JWT-authenticated per-restaurant rooms (`restaurant:<id>`) push new orders, item statuses, table changes, bills, low-stock alerts, guest requests, and reservations in real time — zero manual refreshes. Read-only `table:<id>` rooms keep QR guests updated live too.
- **Kitchen Display System (KDS):** Live columns (`New -> Preparing -> Ready`), per-item status transitions, live elapsed timers, and automatic highlighting for delayed orders (>15 minutes).
- **Cashier & Billing:** Generates itemized bills (`subtotal + tax + service charge`), settles via **Cash / Card / UPI**, and automatically frees the table across all connected screens.

### Smart Guest Experience & Accessibility
- **Audio Dish Reader (Web Speech API):** Every menu item on both the **Waiter** and **Public QR** menus includes a **Listen / Stop** button that reads aloud the dish name, price, veg/non-veg status, description, ingredients used, and how it is prepared — with zero extra backend or paid API cost.
- **Expandable Ingredients & Prep Panel:** Each dish card pairs audio narration with an **Ingredients & Prep** toggle displaying ingredient chips and step-by-step preparation notes (editable from `/owner/menu`).
- **Public QR Customer Menu (`/menu/:tableId`):** No-login mobile menu with live item availability, cart ordering, **Call Waiter / Water / Request Bill** service buttons, live order tracking, and post-meal food & service ratings.
- **Public Reservations (`/reserve/:restaurantSlug`):** Online booking form with instant staff calendar/list updates, **Confirm / Cancel / No-Show**, and **Seat Now** (assigns a vacant table and marks it occupied live).

### Inventory, Analytics & AI
- **Atomic Recipe Inventory Deduction:** Menu items store ingredient recipes (`[{ ingredient, qty }]`). Placing an order atomically decrements stock with MongoDB `$inc`, triggering instant low-stock socket toasts and banners.
- **Menu Management & "86" Toggle:** Full CRUD for categories and dishes plus a one-tap availability toggle that immediately hides sold-out items from waiter and QR menus.
- **MongoDB Aggregation Analytics:** Real `$match`, `$unwind`, `$group`, and `$sort` pipelines power today/month revenue KPIs, cancellations, 14-day revenue chart, top-selling dishes, 30-day predicted busy hours, and average guest ratings.
- **Operational Reports (`/owner/reports`):** Sales, Orders, and live Inventory reports exportable as real **CSV**, **Excel (`.xlsx` via `exceljs`)**, and **PDF (`pdfkit`)** files with date-range filtering.
- **Optional Claude AI Assistant:** Sends a live JSON snapshot (revenue, top items, table status, low stock, today's reservations) to the Anthropic Claude API (`ANTHROPIC_API_KEY`). Gracefully displays *"Not configured"* when no key is provided.

### Security, UI & Theme
- **JWT + Refresh Cookie Auth & RBAC:** Short-lived access tokens (`15m`, stored in memory only) + SHA-256 hashed `httpOnly` refresh cookies (`7d`, `secure: true` + `sameSite: "none"` in production, `sameSite: "lax"` in dev) with a reusable `authorize(...roles)` middleware mirrored by `<ProtectedRoute>`.
- **Light & Dark Theme Toggle:** Emerald SaaS palette supporting persisted **Light Mode** (warm neutral canvas) and **Dark Mode** (deep emerald surfaces) across the landing page, login/signup, all 5 dashboards, and the public QR menu.
- **Polished Auth UX:** Split-screen Sign-In (`/login`) and Sign-Up (`/signup`) pages with accessible **password visibility eye toggles** (`Eye` / `EyeOff`), inline validation, and visible demo credentials.

---

## Architecture

```text
React 18 + TypeScript + Vite + Tailwind CSS (Vercel)
   │  REST API (Axios + JWT access token + httpOnly refresh cookie)
   │  Socket.IO (JWT-authenticated restaurant:<id> & public table:<id> rooms)
   ▼
Node.js + Express + TypeScript + Socket.IO (Render)
   routes ──▶ controllers ──▶ services ──▶ models
   │
   ▼
MongoDB Atlas (Mongoose + $match / $group / $sort aggregation pipelines)
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, React Router, Recharts, Axios, `socket.io-client`, `react-hot-toast`, Lucide React, Web Speech API |
| **Backend** | Node.js, Express, TypeScript, Mongoose, Socket.IO, JWT, `bcryptjs`, Zod, Helmet, CORS, `express-rate-limit`, `cookie-parser`, `morgan` |
| **Reports** | `exceljs` (`.xlsx`) and `pdfkit` (`.pdf`) |
| **Database** | MongoDB Atlas |
| **AI (optional)** | Anthropic Claude API (`ANTHROPIC_API_KEY`) |
| **Deployment** | Vercel (Frontend), Render (Backend Web Service) |

---

## Folder Structure

```text
dineflow/
├── backend/
│   ├── src/
│   │   ├── config/        # Environment & MongoDB connection
│   │   ├── controllers/   # HTTP request handlers
│   │   ├── middleware/    # JWT authenticate, RBAC authorize(...roles), Zod validate, errors
│   │   ├── models/        # 11 restaurant-scoped Mongoose schemas + indexes
│   │   ├── routes/        # 13 REST API routers
│   │   ├── seed/          # Idempotent demo data seed script
│   │   ├── services/      # Business logic (auth, orders, analytics, reports, AI)
│   │   ├── sockets/       # Socket.IO server & room emitters
│   │   ├── utils/         # JWT, cookies, asyncHandler, AppError
│   │   ├── validators/    # Zod request schemas
│   │   ├── app.ts         # Express app + /health endpoint
│   │   └── server.ts      # HTTP + Socket.IO entrypoint
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── api/           # Axios client with automatic token refresh
│   │   ├── components/    # BrandLogo, ProtectedRoute, DishAudioButton, ThemeToggle, Spinner
│   │   ├── context/       # AuthContext, SocketContext, ThemeContext
│   │   ├── layouts/       # Shared DashboardShell
│   │   ├── pages/         # public/, auth/, owner/, manager/, waiter/, kitchen/, cashier/
│   │   ├── types/         # TypeScript interfaces
│   │   └── utils/         # format, roles, speech
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
├── render.yaml
├── .gitignore
└── README.md
```

---

## Local Setup

### 1. Backend
```powershell
cd backend
Copy-Item .env.example .env
# Fill in MONGO_URI, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET (optional: ANTHROPIC_API_KEY)
npm install
npm run seed
npm run dev            # http://localhost:5000
```

### 2. Frontend (new terminal)
```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev            # http://localhost:5173
```

---

## Try the Real-Time Flow

1. Open **`/waiter`** in one tab and **`/kitchen`** in another.
2. On **`/waiter`**, click **Listen** on *Creamy Garlic Pasta* or *Butter Chicken* to hear its ingredients and preparation steps, then add it to a table and press **Send to Kitchen**.
3. Watch the ticket appear instantly on **`/kitchen`** without refreshing.
4. Click **Start Cooking** → **Mark Ready** on **`/kitchen`**.
5. Open **`/cashier`**, generate the itemized bill, and settle by **Cash / Card / UPI** — watch the table automatically return to **Vacant** across every open tab.
6. Click the **Moon / Sun** toggle in any top bar to switch between **Light** and **Dark** themes.

---

## Deployment

- **Backend (Render):** Configured via [`render.yaml`](render.yaml) (`runtime: node`, `plan: free`, `rootDir: backend`, `buildCommand: npm install --include=dev && npm run build`, `startCommand: npm start`, `healthCheckPath: /health`). Set `MONGO_URI` and `CLIENT_ORIGIN=https://dineflow-one-mu.vercel.app` (no trailing slash).
- **Frontend (Vercel):** Configured with [`frontend/vercel.json`](frontend/vercel.json) SPA rewrites and `Root Directory: frontend`. Set `VITE_API_URL=https://dineflow-api-bf17.onrender.com/api`.

---

## Resume Highlights

- **Architected** an Express.js/MongoDB REST API separating routing, business logic, services, and access control to power five role-based dashboards (`owner`, `manager`, `waiter`, `chef`, `cashier`).
- **Implemented** JWT authentication (short-lived access token + SHA-256 hashed `httpOnly` refresh cookie) with reusable `authorize(...roles)` RBAC middleware mirrored by a frontend `ProtectedRoute`.
- **Built** real-time order synchronization with Socket.IO using JWT-authenticated restaurant rooms to push kitchen, table, billing, inventory, service-request, and reservation updates with no manual refresh.
- **Designed** 11 restaurant-scoped Mongoose schemas and `$match`/`$group`/`$sort` aggregation pipelines for atomic `$inc` recipe inventory deduction, QR ordering with audio narration, reservations, operational analytics, and real Excel/PDF/CSV reporting.
