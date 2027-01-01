# TeleCare — Telecom Customer Self-Care & Plan Management Portal

A modular-monolith web application with three role-based interfaces sharing one API and one PostgreSQL database:

| Interface | Path | Roles |
|---|---|---|
| Customer Portal | `/customer` | `CUSTOMER` |
| Customer Care Agent Console | `/agent` | `AGENT`, `SUPERVISOR` |
| Product Admin Console | `/admin` | `PRODUCT_ADMIN` |

External telecom systems (billing, payment gateway, provisioning, usage mediation, SMS) are simulated by **mock adapters** behind typed interfaces — nothing connects to real operator infrastructure.

> **[Module 1 — Authentication and user management](docs/module-1.md)** is available with mobile verification and SIM recovery. Architecture, database, auth/RBAC, API routing, UI shell and all role pages exist. Business workflows (recharge, payment, plan activation, usage, complaints…) are scaffolded and arrive in later phases. See [docs/development-roadmap.md](docs/development-roadmap.md).

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS 3, React Router 7, Axios, Recharts, lucide-react |
| Backend | Node.js 22, Express 4, TypeScript, Zod 4, Pino, Helmet, JWT (jsonwebtoken), bcryptjs |
| Database | PostgreSQL 16 (Docker), Prisma 6 ORM |
| Quality | ESLint 9 (flat config), Prettier, Vitest, Supertest, Testing Library |

## Folder structure

```
telecom_selfservice/
├── package.json            # npm workspaces root (backend, frontend) + orchestration scripts
├── docker-compose.yml      # PostgreSQL 16 on host port 5433
├── .env.example            # all configuration keys (copy to .env)
├── backend/
│   ├── src/
│   │   ├── app.ts / server.ts          # Express app factory / process entry point
│   │   ├── config/                      # env (Zod-validated), logger, prisma client, RBAC permissions
│   │   ├── middleware/                  # auth (JWT + role/permission guards), validate, errors, request logging
│   │   ├── modules/<feature>/           # routes → controller → service per feature (13 modules)
│   │   ├── integrations/                # billing, payment, provisioning, usage, sms: interface + mock adapter
│   │   ├── utils/                       # AppError, asyncHandler, response envelope, scaffoldRouter
│   │   └── types/                       # Express request augmentation
│   └── tests/                           # Vitest + Supertest API tests
├── frontend/
│   └── src/
│       ├── components/ui/               # design-system primitives (Button, Card, StatCard, DataTable, …)
│       ├── components/layout/           # Sidebar, Topbar
│       ├── layouts/                     # DashboardLayout (shared shell), AuthLayout
│       ├── pages/{customer,agent,product-admin}/
│       ├── routes/                      # AppRoutes, ProtectedRoute, role navigation config
│       ├── services/                    # axios client, auth & portal services
│       ├── context/ hooks/ types/       # auth + notification providers, useAuth/useNotify/useAsync
│       └── test/                        # routing & login tests
├── database/
│   ├── schema.prisma                    # data model (20 entities)
│   ├── migrations/                      # Prisma SQL migrations
│   └── seed/seed.ts                     # fictional development data
├── docs/                                # architecture, database, API, roadmap
└── tests/                               # reserved for cross-cutting e2e suites (see tests/README.md)
```

> Deviation from the suggested layout: the Prisma schema is a single file at `database/schema.prisma` (instead of a `database/schema/` folder) so Prisma places migrations in `database/migrations/` as required.

## Getting started

### Prerequisites
- Node.js ≥ 20 (developed on 22) and npm ≥ 9
- Docker (for PostgreSQL) — or any PostgreSQL ≥ 14 you point `DATABASE_URL` at

### 1. Configure
```bash
cp .env.example .env
# then edit .env:
#   POSTGRES_PASSWORD / DATABASE_URL  – a local DB password
#   JWT_SECRET                        – node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
#   SEED_DEFAULT_PASSWORD             – password given to every seeded demo user
```
`.env` lives at the repository root and is read by the API, the Prisma CLI and Vite. It is git-ignored; never commit it.

### 2. Install, start the database, migrate, seed
```bash
npm run setup          # = npm install && db:up && db:deploy && db:seed
```

### 3. Run
```bash
npm run dev            # API on http://localhost:4000, web on http://localhost:5173
# or separately:
npm run dev:backend
npm run dev:frontend
```
Open http://localhost:5173 and sign in with a demo account (password = your `SEED_DEFAULT_PASSWORD`):

| Email | Role | Lands on |
|---|---|---|
| `customer1@example.com` … `customer5@example.com` | CUSTOMER | `/customer` |
| `agent1@example.com`, `agent2@example.com` | AGENT | `/agent` |
| `supervisor@example.com` | SUPERVISOR | `/agent` |
| `productadmin@example.com`, `productadmin2@example.com` | PRODUCT_ADMIN | `/admin` |

Health check: `curl http://localhost:4000/api/v1/health`

## Commands (repo root)

| Command | What it does |
|---|---|
| `npm run dev` | API (tsx watch) and web (Vite) together |
| `npm run build` | Compile API to `backend/dist`, build web to `frontend/dist` |
| `npm test` | Backend tests (needs migrated + seeded DB) then frontend tests |
| `npm run lint` / `npm run typecheck` / `npm run format` | ESLint / `tsc` / Prettier across workspaces |
| `npm run db:up` / `db:down` | Start / stop the PostgreSQL container |
| `npm run db:migrate` | Create + apply a new migration after editing `schema.prisma` (dev) |
| `npm run db:deploy` | Apply existing migrations (CI / fresh DB) |
| `npm run db:seed` | Wipe and re-seed development data (refuses when `NODE_ENV=production`) |
| `npm run db:reset` | Drop, re-migrate and re-seed |
| `npm run db:studio` | Prisma Studio data browser |
| `npm start -w backend` | Run the compiled API (`node dist/server.js`) |

## Environment variables

| Key | Used by | Purpose |
|---|---|---|
| `DATABASE_URL` | API, Prisma CLI | PostgreSQL connection string |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | docker-compose | Container credentials |
| `NODE_ENV` | API | `development` \| `test` \| `production` |
| `PORT`, `API_PREFIX` | API | Listen port (4000) and route prefix (`/api/v1`) |
| `CORS_ORIGINS` | API | Comma-separated allowed browser origins |
| `LOG_LEVEL` | API | Pino level (`info` default; silent under test) |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | API | HS256 signing secret (≥ 32 chars, validated at boot) and token lifetime |
| `INTEGRATION_MODE` | API | `mock` (only option in Phase 1) |
| `SEED_DEFAULT_PASSWORD` | seed | Demo user password (≥ 8 chars) |
| `VITE_API_BASE_URL` | web | API base URL used by the browser |

The API validates its configuration with Zod on startup and exits with a list of problems if anything is missing or malformed.

## Documentation
- [Architecture](docs/architecture.md) — layers, request flow, auth, integrations, diagrams
- [Database design](docs/database-design.md) — entities, relationships, ER diagram
- [API structure](docs/api-structure.md) — conventions, envelopes, every endpoint
- [Development roadmap](docs/development-roadmap.md) — status and upcoming phases
