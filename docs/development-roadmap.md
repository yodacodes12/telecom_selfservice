# Development roadmap

## Phase 1 — Foundation ✅ (current)

| Area | Delivered |
|---|---|
| Repository | npm workspaces monorepo (backend, frontend), Docker Compose PostgreSQL, shared root `.env`, ESLint + Prettier |
| Backend | Express app factory, Zod-validated config, Pino request logging with request ids, Helmet, CORS allow-list, validation middleware, central error envelope, 13 routed modules |
| Database | Prisma schema with 20 entities and 21 enums, initial migration, fictional development seed |
| Auth | Password login issuing HS256 JWT, `/auth/me`, `authenticate` / `requireRole` / `requirePermission` middleware, shared permission matrix for 4 roles |
| Integrations | Typed interfaces + mock adapters for billing, payment, provisioning, usage mediation, SMS; registry with health reporting |
| Frontend | Responsive shell (sidebar, top bar, mobile drawer), design-system components, loading/error/empty states, toasts, protected + role-based routing, login page, 18 role pages (7 customer, 6 agent, 5 admin) |
| Live data in UI | Customer dashboard & connections (`/customers/me`), plan catalog (`/plans/catalog`), system-health cards (`/health`) |
| Tests | 47 backend (health, routing, RBAC, validation, auth, catalog, integrations) + 15 frontend (guards, role navigation, login flow) |

Everything else on screen is labelled **"Planned for Phase N"** with illustrative preview data.

## Proposed next phases

| Phase | Theme | Main items |
|---|---|---|
| **2** | Customer identity & read models | OTP login (generation, expiry, verification, attempt limits, lockout) via SMS mock; realistic mock simulators for usage + SMS; `/connections/mine`, connection details; usage summary/history from buckets + records; profile update; audit logging of auth events; refresh-token strategy |
| **3** | Commerce | Plan comparison & recommendations, eligibility evaluation, plan activation/change via provisioning mock; add-on purchase/cancel; prepaid recharge and postpaid bill payment through payment mock with idempotency and failure handling; bills/recharge history; usage caps + threshold alerts; notifications |
| **4** | Customer care | Customer search & 360° view, ticket and service-request workflows with SLA, assignment and escalation; goodwill credit request → supervisor approval → billing adjustment; suspend/resume |
| **5** | Product administration | Plan & add-on CRUD with lifecycle (draft → scheduled → active → retired), eligibility rule builder, scheduled launch/retire jobs, audit-log viewer, catalog analytics (Recharts) |
| **6** | Hardening & acceptance | The eight acceptance-test scenarios as end-to-end tests (`tests/`), rate limiting, security review, performance, accessibility audit, CI pipeline, deployment configuration, Prisma 7 upgrade |

## Known limitations of Phase 1

- Password login only; customer OTP flow, account lockout and refresh tokens are not implemented. JWTs are stateless (logout does not revoke).
- Most module endpoints intentionally return `501 NOT_IMPLEMENTED`.
- Mock adapters report healthy but every operation throws `IntegrationNotImplementedError`.
- Several UI figures (usage, bills, queues, catalog KPIs) are static preview data, clearly labelled on each page.
- Backend tests that hit the database expect a migrated and seeded dev DB (no isolated test database yet).
- `npm audit` reports high-severity advisories in transitive dependencies of the Prisma 6 CLI (`effect`, `deepmerge-ts` via `@prisma/config`); the fix requires the breaking Prisma 7 upgrade, scheduled for Phase 6 or sooner.
- No rate limiting yet on `/auth/login`.
