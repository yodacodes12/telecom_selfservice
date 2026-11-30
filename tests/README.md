# Tests

Tests live next to the package they exercise so each workspace runs them with its own toolchain:

| Suite | Location | Runner | Needs DB? |
|---|---|---|---|
| API health, routing, RBAC, validation, auth, integrations | `backend/tests/*.test.ts` | Vitest + Supertest | Yes — migrated **and seeded** (`auth.test.ts`, `health.test.ts`) |
| Route guards, role navigation, login flow | `frontend/src/test/*.test.ts(x)` | Vitest + Testing Library (jsdom) | No — services are mocked |

Run everything from the repo root with `npm test`.

This top-level folder is reserved for cross-cutting suites added later (end-to-end browser tests for the acceptance scenarios, contract tests against integration adapters).
