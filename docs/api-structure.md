# API structure

Base URL: `http://localhost:4000/api/v1` (prefix configurable via `API_PREFIX`).

## Conventions

- **Format:** JSON request and response bodies; `Content-Type: application/json`; body limit 100 kB.
- **Versioning:** URL prefix `/api/v1`. Breaking changes go to `/api/v2`.
- **Resources:** plural nouns (`/plans`, `/tickets`); the caller's own resources use `/me` or `/mine`; actions that aren't CRUD use a verb sub-resource (`/plans/:id/activate`).
- **Auth:** `Authorization: Bearer <JWT>` on everything except `/health`, `/auth/login` and `/auth/otp/*`.
- **Tracing:** every response carries `x-request-id` (echoed if the client sent one).

### Success envelope
```json
{ "success": true, "data": { … }, "meta": { "count": 7 } }
```

### Error envelope
```json
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Request validation failed", "details": { … } } }
```

| HTTP | `code` | When |
|---|---|---|
| 400 | `BAD_REQUEST` | Malformed JSON or bad input outside schema validation |
| 401 | `UNAUTHORIZED` | Missing, invalid or expired token; bad credentials |
| 403 | `FORBIDDEN` | Authenticated but role/permission not allowed; inactive account |
| 404 | `NOT_FOUND` | Unknown route or record |
| 409 | `CONFLICT` | Unique-constraint violation |
| 422 | `VALIDATION_ERROR` | Zod validation failed — `details.{params,query,body}.fieldErrors` |
| 501 | `NOT_IMPLEMENTED` | Endpoint is routed and guarded but belongs to a later phase |
| 500 | `INTERNAL_ERROR` | Unexpected error (stack included only outside production) |
| 503 | — | `/health` when the database is unreachable |

## Endpoints

Legend — **✅ implemented**, **⏳ routed + guarded, returns 501** (phase shown). Every module also answers `GET /<module>` (any authenticated role) with a description and the endpoints the caller's role may use.

### Health
| Method | Path | Auth | Status |
|---|---|---|---|
| GET | `/health` | public | ✅ API status, uptime, DB connectivity + latency, integration adapter health; 200 or 503 |

### Auth — `/auth`
| Method | Path | Roles | Status |
|---|---|---|---|
| POST | `/auth/login` | public | ✅ `{ email, password }` → `{ token, tokenType, expiresIn, user }` |
| GET | `/auth/me` | any | ✅ current user with role and permissions |
| POST | `/auth/logout` | any | ✅ 204 (stateless; client discards token) |
| POST | `/auth/otp/request` | public | ✅ login, register or lost SIM |
| POST | `/auth/otp/verify` | public | ✅ verify challenge |
| POST | `/auth/account/request` | CUSTOMER | ✅ link, alternate contact or SIM replacement |
| POST | `/auth/account/verify` | CUSTOMER | ✅ verify and save the requested change |

### Customers — `/customers`
| Method | Path | Roles | Status |
|---|---|---|---|
| GET | `/customers/me` | CUSTOMER | ✅ own profile with accounts and connections |
| PATCH | `/customers/me` | CUSTOMER | ✅ edit profile |
| GET | `/customers/search` | AGENT, SUPERVISOR | ⏳ 4 |
| GET | `/customers/:id` | AGENT, SUPERVISOR | ⏳ 4 |
| GET | `/customers/:id/timeline` | AGENT, SUPERVISOR | ⏳ 4 |

### Plans — `/plans`
| Method | Path | Roles | Status |
|---|---|---|---|
| GET | `/plans/catalog?type=PREPAID\|POSTPAID` | any | ✅ ACTIVE plans, sorted by type and price |
| GET | `/plans/catalog/:id` | any | ✅ single ACTIVE plan (UUID validated) |
| GET | `/plans/recommendations` | CUSTOMER, AGENT, SUPERVISOR | ⏳ 3 |
| POST | `/plans/compare` | CUSTOMER, AGENT, SUPERVISOR | ⏳ 3 |
| POST | `/plans/:id/activate` | CUSTOMER, AGENT, SUPERVISOR | ⏳ 3 |

### Connections — `/connections`
| Method | Path | Roles | Phase |
|---|---|---|---|
| GET | `/connections/mine` | CUSTOMER | ✅ linked lines |
| GET | `/connections/:id` | CUSTOMER, AGENT, SUPERVISOR | ✅ connection details |
| POST | `/connections/:id/suspend` · `/resume` | AGENT, SUPERVISOR | ⏳ 4 |

### Usage — `/usage`
| Method | Path | Roles | Phase |
|---|---|---|---|
| GET | `/usage/connections/:connectionId/summary` | CUSTOMER, AGENT, SUPERVISOR | ⏳ 2 |
| GET | `/usage/connections/:connectionId/history` | CUSTOMER, AGENT, SUPERVISOR | ⏳ 2 |
| GET | `/usage/connections/:connectionId/caps` | CUSTOMER, AGENT, SUPERVISOR | ⏳ 3 |
| PUT | `/usage/connections/:connectionId/caps` | CUSTOMER | ⏳ 3 |

### Billing — `/billing`
| Method | Path | Roles | Phase |
|---|---|---|---|
| GET | `/billing/accounts/:accountId/bills` | CUSTOMER, AGENT, SUPERVISOR | ⏳ 3 |
| GET | `/billing/bills/:billId` | CUSTOMER, AGENT, SUPERVISOR | ⏳ 3 |
| GET | `/billing/connections/:connectionId/recharges` | CUSTOMER, AGENT, SUPERVISOR | ⏳ 3 |

### Payments — `/payments`
| Method | Path | Roles | Phase |
|---|---|---|---|
| POST | `/payments/recharge` | CUSTOMER | ⏳ 3 |
| POST | `/payments/bill` | CUSTOMER | ⏳ 3 |
| GET | `/payments/:id` | CUSTOMER, AGENT, SUPERVISOR | ⏳ 3 |

### Add-ons — `/addons`
| Method | Path | Roles | Phase |
|---|---|---|---|
| GET | `/addons/catalog` | CUSTOMER, AGENT, SUPERVISOR | ⏳ 3 |
| POST | `/addons/:id/purchase` | CUSTOMER | ⏳ 3 |
| DELETE | `/addons/subscriptions/:subscriptionId` | CUSTOMER, AGENT, SUPERVISOR | ⏳ 3 |

### Tickets — `/tickets`
| Method | Path | Roles | Phase |
|---|---|---|---|
| GET | `/tickets/mine` | CUSTOMER | ⏳ 4 |
| POST | `/tickets` | CUSTOMER, AGENT, SUPERVISOR | ⏳ 4 |
| GET | `/tickets/queue` | AGENT, SUPERVISOR | ⏳ 4 |
| PATCH | `/tickets/:id` | AGENT, SUPERVISOR | ⏳ 4 |
| GET | `/tickets/service-requests` | AGENT, SUPERVISOR | ⏳ 4 |

### Agents — `/agents`
| Method | Path | Roles | Phase |
|---|---|---|---|
| GET | `/agents/dashboard` | AGENT, SUPERVISOR | ⏳ 4 |
| POST | `/agents/goodwill-credits` | AGENT, SUPERVISOR | ⏳ 4 |
| POST | `/agents/goodwill-credits/:id/approve` | SUPERVISOR | ⏳ 4 |

### Admin — `/admin`
| Method | Path | Roles | Phase |
|---|---|---|---|
| GET / POST | `/admin/plans` | PRODUCT_ADMIN | ⏳ 5 |
| PUT | `/admin/plans/:id` | PRODUCT_ADMIN | ⏳ 5 |
| POST | `/admin/addons` | PRODUCT_ADMIN | ⏳ 5 |
| PUT | `/admin/eligibility-rules/:planId` | PRODUCT_ADMIN | ⏳ 5 |
| POST | `/admin/launches` | PRODUCT_ADMIN | ⏳ 5 |
| GET | `/admin/audit-logs` | PRODUCT_ADMIN, SUPERVISOR | ⏳ 5 |

### Notifications — `/notifications`
| Method | Path | Roles | Phase |
|---|---|---|---|
| GET | `/notifications/mine` | CUSTOMER | ⏳ 3 |
| PATCH | `/notifications/:id/read` | CUSTOMER | ⏳ 3 |

## Adding an endpoint

1. Define a Zod schema in `<module>.schemas.ts`.
2. Implement logic in `<module>.service.ts` (Prisma + `integrations.*`); throw `AppError` for expected failures.
3. Add a thin controller function.
4. Register the route with `authenticate`, `requireRole(...)`/`requirePermission(...)` and `validate({...})`, and remove the matching planned entry from `scaffoldRouter`.
5. Add Supertest coverage in `backend/tests`.
