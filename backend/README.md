# Mission SDE — Backend

REST API for Mission SDE. See `BACKEND_ARCHITECTURE.md` (project root) for
the full architecture writeup this scaffold implements.

## Status

**Phase 3 in progress.** Two domains are fully implemented:

- `GET /api/v1/dashboard` — see `docs/api/dashboard.md`
- Daily Missions (`GET/POST/PATCH/DELETE /api/v1/daily-missions`, `GET
  /api/v1/daily-missions/categories`) — replaces the frontend's former
  localStorage persistence; see `docs/api/dailyMissions.md`

Every other domain (auth, user, DSA journey, CS Core, etc.) still has
real, wired-up routing, middleware, validation, error handling, and
logging — but every service/repository method for those domains still
throws `ApiError.notImplemented()`. They'll be implemented one at a time,
the same way Dashboard and Daily Missions were.

## Stack

Node.js · Express · PostgreSQL · Prisma · JWT · Zod · Winston

## Getting started

```bash
npm install

# Copy the env template and fill in real values (a working .env with dev
# placeholder secrets is already included for local development).
cp .env.example .env

# Create the database, then run migrations once the schema is finalized:
npm run prisma:migrate

npm run dev
```

The server starts on `http://localhost:4000` by default. Health check:

```bash
curl http://localhost:4000/health
```

The full versioned API is mounted at `http://localhost:4000/api/v1`.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Starts the server with `node --watch` (auto-restarts on file changes) |
| `npm start` | Starts the server without watch mode (production) |
| `npm run prisma:generate` | Regenerates the Prisma client from `schema.prisma` |
| `npm run prisma:migrate` | Creates/applies a migration in development |
| `npm run prisma:deploy` | Applies existing migrations (production) |
| `npm run prisma:studio` | Opens Prisma Studio, a GUI for browsing the database |
| `npm run prisma:seed` | Runs `prisma/seed.js` |
| `npm test` | Runs all unit + integration tests |

## Folder structure

See `BACKEND_ARCHITECTURE.md` section 2 for the full explanation of every
folder. Short version:

```
src/
├── config/        env, database, constants
├── routes/        HTTP path -> controller wiring, versioned under v1/
├── controllers/    thin request/response glue, no business logic
├── services/       business logic (currently all stubs)
├── repositories/   the only layer that talks to Prisma (currently all stubs)
├── models/mappers/ reshapes DB rows into the frontend's expected API shape
├── middleware/     auth, validation, error handling, rate limiting
├── validation/     Zod schemas for every write endpoint
├── utils/          ApiError, ApiResponse, asyncHandler, jwt, logger
└── types/          JSDoc typedefs for editor autocomplete
```

## Connecting the frontend

Not done in this phase. Once the API has real logic, the frontend's
`src/services/dataService.js` `fetchXView()` functions (currently backed
by `simulateRequest()`, a fake network layer) swap their implementation
for a real `fetch()` call to this API — the response shape was
deliberately designed to match what the frontend already expects, so this
should be a small, mechanical change per page rather than a rewrite.
