# Mission SDE — Full-Stack Integrated

This is the Mission SDE frontend (React 19 + Vite) wired to the Mission SDE
backend (Node/Express/Prisma/PostgreSQL) with real HTTP calls, replacing the
frontend's previous static/mock data.

```
mission-sde/
├── frontend/   React + Vite app
└── backend/    Express + Prisma API
```

## What changed in this integration

See `INTEGRATION_NOTES.md` for the full write-up. Short version:

- Added `frontend/src/services/apiClient.js` — centralized HTTP client with
  JWT auth, automatic refresh-and-retry on 401, and error normalization.
- Added `frontend/src/context/AuthContext.jsx`, `Login.jsx`, `Register.jsx`,
  and `ProtectedRoute.jsx` — the frontend previously had no auth code at all.
- Added `frontend/src/services/dataService.js` — one function per backend
  endpoint (`fetchDashboardView()`, `fetchDailyTasks()`, etc.).
- Converted every page from importing static data in `src/data/*.js` to
  fetching from the backend via `useApiView`, with shared loading/error/retry
  UI in `frontend/src/components/PageState.jsx`.
- `useDailyTasks` now persists to PostgreSQL via the Daily Missions API
  instead of `localStorage`, with optimistic UI updates.
- Fixed one backend bug: the refresh-token cookie was scoped to
  `/api/auth/refresh` but the route is mounted at `/api/v1/auth/refresh`, so
  it would never have been sent back by the browser.

## Setup

### Backend

```bash
cd backend
cp .env.example .env   # fill in DATABASE_URL, JWT secrets, etc.
npm install
npm run prisma:migrate
npm run dev             # starts on http://localhost:4000
```

### Frontend

```bash
cd frontend
cp .env.example .env    # defaults to http://localhost:4000/api/v1
npm install
npm run dev              # starts on http://localhost:5173
```

Register a new account at `http://localhost:5173/register`, or seed the
database (`npm run prisma:seed` if configured in the backend) and log in
with the seeded demo user.

## Notes / known gaps

- `frontend/src/data/dailyMissionData.js` (category labels/icons) and
  `frontend/src/data/navigation.js` (sidebar nav) are intentionally still
  static — they're UI configuration, not user data, and the backend has no
  matching per-user table for them.
- A few components required small field-mapping fixes to bridge the
  backend's `{ current, target }` progress shape (and icon/category *keys*,
  since components can't travel over JSON) — documented in
  `INTEGRATION_NOTES.md`.
