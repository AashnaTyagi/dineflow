# DineFlow — Smart Restaurant Operations Platform

A real-time full-stack platform that replaces pen-and-paper ordering between waiters and the kitchen, with five role-based dashboards, automated recipe inventory deduction, public QR customer ordering, dish audio narration, dark/light theme support, table reservations, analytics, and Excel/PDF/CSV reports.

> **Live Demo:** _Add your Vercel URL here (e.g. `https://dineflow.vercel.app`)_  
> **API Health:** _Add your Render URL here (e.g. `https://dineflow-api.onrender.com/health`)_

---

## Overview

DineFlow unifies front-of-house staff, kitchen teams, cashiers, managers, and owners inside one real-time workspace — eliminating handwritten tickets and manual refreshes. Built with an emerald SaaS design system featuring full **light & dark mode** support and responsive mobile-friendly layouts.

## Key Features

- **Five Role-Based Dashboards:** Dedicated workspaces for **Owner** (`/owner`), **Manager** (`/manager`), **Waiter** (`/waiter`), **Chef KDS** (`/kitchen`), and **Cashier** (`/cashier`).
- **JWT + Refresh Cookie Auth & RBAC:** Short-lived access tokens kept in memory + SHA-256 hashed `httpOnly` refresh cookies (`sameSite: "none"` + `secure: true` in production) + reusable `authorize(...roles)` middleware mirrored by `<ProtectedRoute>`.
- **Polished Auth UX:** Split-screen Sign-In (`/login`) and Sign-Up (`/signup`) with mandatory accessible **password visibility eye toggles**, inline validation, and clearly visible one-tap demo logins.
- **Real-Time Socket.IO Sync:** JWT-authenticated per-restaurant rooms push new orders, item status updates, table states, bills, low-stock alerts, service requests, and reservations with zero manual refresh.
- **Kitchen Display System (KDS):** Live columns (`New -> Preparing -> Ready`), per-item status controls, elapsed timers, and automatic highlighting for delayed orders (>15 min).
- **Cashier & Billing:** Generates itemized bills (`subtotal + tax + service charge`), settles by Cash / Card / UPI, and automatically frees the table on payment.
- **Inventory & Recipe Automation:** Ingredients linked to menu-item recipes deduct atomically with `$inc` when orders are placed, triggering live low-stock alerts and one-click restocking.
- **Menu Management & "86" Toggle:** CRUD for categories and dishes with preparation steps and one-tap availability toggle that hides sold-out items instantly from waiter and QR menus.
- **Public QR Customer Menu (`/menu/:tableId`):** No-login guest menu with live availability, cart ordering, **Call Waiter / Water / Request Bill** buttons, live order tracking, and post-meal food & service ratings.
- **Dish Audio Reader & Preparation Panel:** Built-in browser **Listen / Stop** button (Web Speech API) on every menu item that reads aloud the dish name, price, veg/non-veg status, ingredients used, and how it is prepared — plus an expandable **Ingredients & Prep** view.
- **Reservations (`/reserve/:restaurantSlug`):** Public booking form and live staff dashboard with Confirm / Cancel / No-Show and **Seat Now** (assigns a vacant table and marks it occupied).
- **Analytics & Operational Reports (`/owner/reports`):** Real MongoDB `$match` / `$group` / `$sort` aggregation pipelines for 14-day revenue, top-selling items, 30-day peak dining hours, and ratings — exportable as **CSV**, **Excel (`.xlsx`)**, and **PDF**.
- **Optional AI Operations Assistant:** Backend sends a live restaurant snapshot (revenue, top items, tables, low stock, today's reservations) to the Anthropic Claude API. Gracefully shows `"Not configured"` if `ANTHROPIC_API_KEY` is omitted.
- **Light / Dark Theme Toggle:** Persisted emerald-tinted dark mode and warm neutral light mode available across the landing page, auth screens, all dashboards, and QR menus.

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

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router, Recharts, Axios, `socket.io-client`, `react-hot-toast`, Lucide React, Web Speech API
- **Backend:** Node.js, Express, TypeScript, Mongoose, Socket.IO, JWT, `bcryptjs`, Zod, Helmet, CORS, `express-rate-limit`, `cookie-parser`, `morgan`
- **Reports:** `exceljs` (`.xlsx`) and `pdfkit` (`.pdf`)
- **Database:** MongoDB Atlas
- **AI (optional):** Anthropic Claude API (`ANTHROPIC_API_KEY`)

---

## Folder Structure

```text
dineflow/
├── backend/
│   ├── src/
│   │   ├── config/        # env & MongoDB connection
│   │   ├── controllers/   # HTTP request handlers
│   │   ├── middleware/    # JWT auth, RBAC authorize(...roles), Zod validate, errors
│   │   ├── models/        # 11 restaurant-scoped Mongoose schemas + indexes
│   │   ├── routes/        # REST API routers
│   │   ├── seed/          # Idempotent demo data seed script
│   │   ├── services/      # Business logic (auth, orders, analytics, reports, AI)
│   │   ├── sockets/       # Socket.IO server & room emitters
│   │   ├── utils/         # JWT, cookies, asyncHandler, AppError
│   │   ├── validators/    # Zod schemas
│   │   ├── app.ts         # Express app + /health
│   │   └── server.ts      # HTTP + Socket.IO entrypoint
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── api/           # Axios client with automatic token refresh
│   │   ├── components/    # BrandLogo, ProtectedRoute, DishAudioButton, UI primitives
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

## Demo Credentials

All seeded demo accounts use the password **`password123`** (restaurant slug: `dineflow-demo-bistro`):

| Role | Email | Dashboard |
| --- | --- | --- |
| Owner | `owner@dineflow.demo` | `/owner` |
| Manager | `manager@dineflow.demo` | `/manager` |
| Waiter | `waiter@dineflow.demo` | `/waiter` |
| Chef | `chef@dineflow.demo` | `/kitchen` |
| Cashier | `cashier@dineflow.demo` | `/cashier` |

The seed script creates 10 tables, 4 categories, 10 ingredients (2 intentionally low-stock), 11 menu items with recipes & preparation steps (including **Butter Chicken** and **Creamy Garlic Pasta**), 14 days of paid orders/bills, 1 live active order, 1 open service request, 3 reservations, and 4 guest reviews.

---

## Try the Real-Time Flow

1. Open `/waiter` in one browser tab and `/kitchen` in another.
2. On `/waiter`, tap a dish's **Listen** button to hear its ingredients and preparation steps, then add it to a table and click **Send to Kitchen**.
3. Watch the ticket appear instantly on `/kitchen` without refreshing.
4. Click **Start Cooking** → **Mark Ready** on `/kitchen`.
5. Open `/cashier`, generate the itemized bill, and settle by **Cash / Card / UPI** — watch the table automatically return to **Vacant** across every open tab.
6. Toggle the **Moon / Sun** button in any top bar to switch between dark and light themes.

---

## Deployment

### Backend → Render
1. Push this repository to GitHub (see commands below).
2. In Render, create a **New → Blueprint** (or **Web Service**) pointing to your repo.
3. `render.yaml` configures `rootDir: backend`, `buildCommand: npm install && npm run build`, `startCommand: npm start`, and `healthCheckPath: /health`.
4. Add environment variables:
   - `NODE_ENV=production`
   - `MONGO_URI=<your MongoDB Atlas URI>`
   - `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET` (auto-generated by Blueprint)
   - `CLIENT_ORIGIN=https://<your-vercel-domain>.vercel.app`
   - `ANTHROPIC_API_KEY=<optional>`
5. Confirm `https://<your-api>.onrender.com/health` returns `{ "status": "ok" }`.

### Frontend → Vercel
1. In Vercel, import the same GitHub repository and set **Root Directory** to `frontend`.
2. `frontend/vercel.json` rewrites all routes to `/index.html` so page refreshes and QR links work.
3. Add environment variable:
   - `VITE_API_URL=https://<your-api>.onrender.com/api`
4. Deploy, then copy your live Vercel URL into Render's `CLIENT_ORIGIN` and redeploy the backend if needed.

---

## GitHub Push (Single `main` Branch, Clean Multiple Commits)

If you want a fresh, clean commit history on a single `main` branch in a new empty GitHub repo:

```powershell
# 1. Start a fresh repo on main
Remove-Item -Recurse -Force .git
git init -b main

# 2. Clean staged commits by feature area
git add .gitignore render.yaml frontend/vercel.json README.md
git commit -m "chore: project setup, gitignore, deploy configs and README"

git add backend/package.json backend/package-lock.json backend/tsconfig.json backend/.env.example backend/src/config backend/src/types backend/src/utils backend/src/middleware backend/src/validators backend/src/models/Restaurant.ts backend/src/models/User.ts backend/src/services/authService.ts backend/src/controllers/authController.ts backend/src/routes/authRoutes.ts backend/src/app.ts backend/src/server.ts
git commit -m "feat(auth): Express API, JWT + httpOnly refresh cookies and RBAC"

git add backend/src/models backend/src/sockets backend/src/services backend/src/routes backend/src/seed
git commit -m "feat(api): orders, Socket.IO rooms, inventory, QR, reservations, reports and AI"

git add frontend/package.json frontend/package-lock.json frontend/tsconfig.json frontend/vite.config.ts frontend/tailwind.config.js frontend/postcss.config.js frontend/.env.example frontend/index.html frontend/src/index.css frontend/src/vite-env.d.ts frontend/src/main.tsx frontend/src/types frontend/src/utils frontend/src/api frontend/src/context frontend/src/components frontend/src/layouts
git commit -m "feat(ui): emerald SaaS design system, theme toggle, audio menu reader and shell"

git add frontend/src/pages frontend/src/App.tsx
git commit -m "feat(pages): landing, auth, five role dashboards, QR menu and reservations"

# 3. Connect and push to your new empty GitHub repo
git remote add origin https://github.com/<your-username>/dineflow.git
git push -u origin main
```

---

## Resume Highlights

- Built **DineFlow**, a full-stack restaurant operations platform (React 18, TypeScript, Express, MongoDB, Socket.IO) powering five RBAC-protected dashboards with JWT access tokens and SHA-256 hashed `httpOnly` refresh-token rotation.
- Engineered JWT-authenticated Socket.IO restaurant rooms pushing live kitchen orders, table states, guest service requests, reservations, and low-stock alerts with zero manual refreshes.
- Designed 11 restaurant-scoped Mongoose schemas and `$match`/`$group`/`$sort` aggregation pipelines for 14-day revenue, top-selling dishes, 30-day peak hours, ratings, and atomic `$inc` recipe inventory deduction.
- Delivered real Excel (`.xlsx`), PDF, and CSV report exports, public QR ordering with Web Speech API dish audio narration, dark/light theming, and an optional Claude AI operations assistant grounded in live database snapshots.
