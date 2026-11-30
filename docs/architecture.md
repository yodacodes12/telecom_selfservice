# Architecture

## Overview

TeleCare is a **modular monolith**: one deployable API, one database, one single-page web app that hosts three role-specific consoles. Feature modules are isolated by folder and by layering so any of them can later be extracted if scale demands it — but no microservices are introduced now.

```mermaid
flowchart LR
  subgraph Browser["Web app (React + Vite)"]
    CP[Customer Portal<br/>/customer]
    AC[Agent Console<br/>/agent]
    PA[Product Admin Console<br/>/admin]
  end

  subgraph API["API (Express, /api/v1)"]
    MW[Middleware<br/>helmet · CORS · JSON · logging<br/>authenticate · requireRole · validate]
    MOD[Feature modules<br/>auth · customers · connections · plans · usage<br/>billing · payments · addons · tickets · agents · admin · notifications]
    INT[Integration registry]
  end

  subgraph Ext["Mock external systems"]
    BIL[Billing]
    PAY[Payment gateway]
    PRV[Provisioning]
    USG[Usage mediation]
    SMS[SMS gateway]
  end

  DB[(PostgreSQL<br/>Prisma)]

  CP & AC & PA -->|HTTPS JSON + Bearer JWT| MW --> MOD
  MOD --> DB
  MOD --> INT
  INT --> BIL & PAY & PRV & USG & SMS
```

## Backend layering

Each feature lives in `backend/src/modules/<feature>/`:

| File | Responsibility |
|---|---|
| `<feature>.routes.ts` | URL → middleware chain (auth, role guard, Zod validation) → controller |
| `<feature>.controller.ts` | Translate HTTP ⇄ service call; no business rules |
| `<feature>.service.ts` | Business logic and data access via Prisma and integrations |
| `<feature>.schemas.ts` | Zod request schemas (types inferred from them) |

Controllers never touch Prisma directly and services never touch `req`/`res`, so business logic is testable without HTTP.

Modules whose logic belongs to later phases use `utils/scaffoldRouter.ts`: each planned endpoint is registered **with its final authentication and role guard** and answers `501 NOT_IMPLEMENTED`. `GET /<module>` lists the endpoints the caller's role may use. This makes routing and RBAC testable today and gives the frontend a stable contract.

### Request flow

```mermaid
sequenceDiagram
  participant B as Browser
  participant M as Middleware
  participant C as Controller
  participant S as Service
  participant D as Prisma / PostgreSQL
  B->>M: POST /api/v1/auth/login {email, password}
  M->>M: helmet, CORS, JSON parse, request id + log
  M->>M: validate(body: loginSchema)
  M->>C: typed req.body
  C->>S: authService.login()
  S->>D: find user + role
  S-->>C: { token, user }
  C-->>B: 200 { success: true, data }
  Note over M,B: Any thrown AppError / ZodError / Prisma error<br/>→ errorHandler → { success:false, error:{code,message} }
```

### Cross-cutting concerns

| Concern | Implementation |
|---|---|
| Configuration | `config/env.ts` loads root `.env`, validates with Zod, exports a frozen `config` |
| Logging | Pino (pretty in dev, JSON in prod, silent in tests) + pino-http with `x-request-id`; auth headers/passwords redacted |
| Errors | `AppError` (status + code); central `errorHandler`; stack traces only outside production |
| Validation | `middleware/validate.ts` — Zod schemas for `params`, `query`, `body`; parsed values replace raw input |
| Security headers | Helmet; `x-powered-by` disabled; 100 kB JSON body limit |
| CORS | Allow-list from `CORS_ORIGINS` |
| Health | `GET /api/v1/health` checks DB (`SELECT 1`) and integration adapters; 503 when DB is down |

## Authentication & authorization

```mermaid
flowchart TD
  L[POST /auth/login] -->|bcrypt compare| T[Signed HS256 JWT<br/>sub, email, role, customerId]
  T --> FE[Frontend stores token<br/>sessionStorage]
  FE -->|Authorization: Bearer| A[authenticate middleware<br/>verify + schema-check payload]
  A --> R{requireRole / requirePermission}
  R -->|allowed| H[Handler]
  R -->|wrong role| F[403 FORBIDDEN]
  A -->|missing/invalid| U[401 UNAUTHORIZED]
```

- **Roles:** `CUSTOMER`, `AGENT`, `SUPERVISOR`, `PRODUCT_ADMIN`.
- **Permissions:** defined once in `backend/src/config/permissions.ts` (`ROLE_PERMISSIONS`). The seed writes the same matrix into the `roles` table, so code and data cannot drift. Supervisors inherit all agent permissions plus `credits:approve` and `audit:read`.
- **Data scoping:** customer-facing endpoints use `req.user.customerId` from the token (e.g. `GET /customers/me`), never a client-supplied id.
- **Login:** email + password in Phase 1 with a generic error message; unknown emails still run a dummy bcrypt comparison so response timing does not reveal which accounts exist. **OTP login, expiry, attempt counting and lockout are Phase 2** (`/auth/otp/*` currently return 501).
- **Credentials:** no secrets in source. `JWT_SECRET` must be ≥ 32 chars or the API refuses to start; seeded users get `SEED_DEFAULT_PASSWORD` from `.env`; the seed refuses to run in production.

### Frontend guards
`routes/ProtectedRoute.tsx` wraps each portal: unauthenticated → `/login` (remembering the target), wrong role → `/unauthorized`. Navigation menus come from `routes/navigation.ts` (`PORTALS`), so a role only ever sees its own console. A 401 from any API call clears the session. These guards are UX only — the API is the security boundary.

## Mock integrations

`backend/src/integrations/<system>/` contains:

- `<system>.interface.ts` — the contract services depend on (`BillingService`, `PaymentGateway`, `ProvisioningService`, `UsageMediationService`, `SmsGateway`), all extending `Integration { name; healthCheck() }`.
- `mock<System>.adapter.ts` — Phase 1 placeholder: healthy `healthCheck()`; operations throw `IntegrationNotImplementedError`.

`integrations/index.ts` is the registry that picks implementations by `INTEGRATION_MODE`. Services import `integrations.payment`, never a concrete class, so realistic simulators (Phase 2+) or real adapters can be dropped in without touching business code.

## Frontend architecture

| Folder | Contents |
|---|---|
| `components/ui` | Design-system primitives: `Button`, `Card`, `StatCard`, `Badge`/`StatusBadge`, `DataTable`, `TextField`/`SelectField`, `PageHeader`, `PhaseNotice`, `LoadingState`/`ErrorState`/`EmptyState`/`SkeletonRows`, `Spinner`, toasts |
| `layouts` | `DashboardLayout` (sidebar + top bar + outlet, responsive drawer < 1024 px) shared by all portals; `AuthLayout` |
| `context` + `hooks` | `AuthProvider`/`useAuth`, `NotificationProvider`/`useNotify`, `useAsync` (loading/error/reload) |
| `services` | Axios instance with token + 401 interceptors, `getErrorMessage`, typed service functions |
| `routes` | Route tree (portal pages lazy-loaded per role), guards, navigation config |

Design tokens live in `tailwind.config.js` (`brand` palette, `accent`, card shadow); every page composes the same primitives, giving the three consoles one visual language. Vendor code is split into long-lived `react-vendor`, `charts-vendor` and `vendor` chunks.
