# Mission SDE 2027

Mission SDE 2027 is a full-stack preparation tracker for software engineering growth. It brings daily execution, DSA practice, CS fundamentals, development skills, projects, resume work, interviews, deadlines, and profile settings into one authenticated app.

The project is built as a React/Vite frontend with a Node.js/Express API, Prisma ORM, and PostgreSQL.

## Live Links

- Frontend: https://mission-sde-2027.vercel.app
- Backend: https://mission-sde-2027.onrender.com
- Repository: https://github.com/sanskritijain23/mission-sde-2027

## Features

- Dashboard: overview cards, progress summaries, current focus, weekly activity, deadlines, and resume/project snapshots.
- Daily Mission: daily tasks with categories, completion tracking, create/update/delete behavior, and fresh-user defaults.
- DSA Journey: topics, solved problems, difficulty breakdown, targets, and progress tracking.
- Development Roadmap: frontend/backend/tools roadmap items, progress controls, status tracking, projects, and goals.
- CS Core Academy: CS subjects, topics, subject progress, topic status, and goals.
- Project Lab: project portfolio tracking, tech stack entries, progress/status updates, featured project behavior, and learning stack.
- Resume Center: profile content, scores, sections, skills, improvements, and resume versions.
- Interview Arena: preparation areas, company tracking, checklist items, and readiness progress.
- Deadlines: user-owned deadline CRUD with due-date ordering.
- Settings and authentication: registration, login, logout, session refresh, profile editing, password change, and account deletion.

## Tech Stack

Frontend:
- React 19
- Vite 6
- React Router
- Tailwind CSS
- Recharts
- Lucide React
- Framer Motion

Backend:
- Node.js 20+
- Express
- Prisma 5
- PostgreSQL
- Zod
- bcrypt
- JSON Web Tokens
- httpOnly refresh-token cookies
- express-rate-limit
- Helmet, CORS, Morgan, Winston

Deployment:
- Vercel for the frontend
- Render for the backend
- Neon PostgreSQL for the database

## Architecture

```text
mission-sde-2027/
  frontend/   React + Vite app
  backend/    Express API, Prisma schema, tests, and server code
```

The frontend talks to the backend through `VITE_API_BASE_URL`, which should include the `/api/v1` prefix. The backend exposes versioned API routes under `/api/v1` and a simple `/health` endpoint for liveness checks.

Most application data is user-owned. Backend controllers use the authenticated user id, and repositories scope reads/writes/deletes to that user where applicable. New accounts are initialized with bootstrap data inside the same registration transaction.

## Authentication and Security

- Access tokens are returned to the frontend after login/register/refresh.
- Refresh tokens are stored as httpOnly cookies and only token hashes are stored in the database.
- Refresh-token rotation includes a unique JWT id (`jti`) so each rotation produces a distinct token.
- Refresh-token reuse/revocation checks are handled on the backend.
- Passwords are hashed with bcrypt.
- CORS is configured for credentialed frontend requests.
- Rate limiting is enabled globally and more strictly on auth routes.
- Express trust proxy is configured for Render with `app.set('trust proxy', 1)`.

## Local Setup

### Backend

```bash
cd backend
npm install
copy .env.example .env
npm run prisma:generate
npm run dev
```

The backend starts on `http://localhost:4000` by default.

For a fresh local PostgreSQL database, set `DATABASE_URL` in `backend/.env`, then sync the schema with Prisma:

```bash
npx prisma db push
```

This repository currently uses Prisma schema sync for local setup. Do not assume committed migrations are present unless a `backend/prisma/migrations/` directory exists in the checked-out copy.

Optional local seed:

```bash
npm run prisma:seed
```

### Frontend

```bash
cd frontend
npm install
copy .env.example .env
npm run dev
```

The frontend starts on `http://localhost:5173` by default.

For a production-style frontend build:

```bash
npm run build
```

## Environment Variables

Backend variables from `backend/.env.example`:

```env
NODE_ENV=development
PORT=4000
API_VERSION=v1
DATABASE_URL=postgresql://user:password@localhost:5432/mission_sde
JWT_ACCESS_SECRET=replace-with-a-long-random-secret
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_SECRET=replace-with-a-different-long-random-secret
JWT_REFRESH_EXPIRES_IN=30d
BCRYPT_SALT_ROUNDS=12
CORS_ORIGIN=http://localhost:5173
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100
LOG_LEVEL=info
```

Frontend variable from `frontend/.env.example`:

```env
VITE_API_BASE_URL=http://localhost:4000/api/v1
```

Use real secret values only in local or deployment environment settings. Do not commit `.env` files.

## Testing

Backend test commands:

```bash
cd backend
npm test
npm run test:unit
npm run test:integration
```

Current verified backend result: `204/204` tests passing.

The frontend build has also been verified with:

```bash
cd frontend
npm run build
```

## Deployment Notes

The deployed app uses:

- Vercel for the React/Vite frontend
- Render for the Express backend
- Neon PostgreSQL for production data

Production configuration should include:

- Frontend `VITE_API_BASE_URL=https://mission-sde-2027.onrender.com/api/v1`
- Backend `CORS_ORIGIN=https://mission-sde-2027.vercel.app`
- Backend `NODE_ENV=production`
- Valid `DATABASE_URL`, `JWT_ACCESS_SECRET`, and `JWT_REFRESH_SECRET`

Production SPA routing is configured on Vercel so direct routes such as `/register`, `/project-lab`, and `/settings` serve the React app instead of returning a platform 404.

## Implementation Notes

See `INTEGRATION_NOTES.md` for the detailed implementation history and integration decisions.

## Author

Sanskriti Jain
