import { Router, type RequestHandler } from 'express';
import type { Role } from '../config/permissions';
import { authenticate, requireRole } from '../middleware/auth';
import { AppError } from './AppError';
import { ok } from './response';

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

export interface PlannedEndpoint {
  method: Method;
  path: string;
  summary: string;
  /** Roles allowed to call the endpoint once implemented (enforced already). */
  roles: Role[];
  phase: number;
}

export interface ScaffoldOptions {
  module: string;
  description: string;
  endpoints: PlannedEndpoint[];
  /** Optional router with endpoints that already have a real implementation. */
  implemented?: Router;
}

/**
 * Builds a module router for Phase 1: real routes (if any) are mounted first,
 * `GET /` describes the module, and each planned endpoint is registered with
 * its final auth/RBAC guards but answers 501 until its phase lands. This lets
 * the frontend and tests exercise routing and authorization today.
 */
export function scaffoldRouter({
  module,
  description,
  endpoints,
  implemented,
}: ScaffoldOptions): Router {
  const router = Router();

  router.get('/', authenticate, (req, res) => {
    ok(res, {
      module,
      description,
      status: 'scaffolded',
      endpoints: endpoints
        .filter((e) => e.roles.includes(req.user!.role))
        .map(({ method, path, summary, phase }) => ({
          method: method.toUpperCase(),
          path,
          summary,
          phase,
        })),
    });
  });

  if (implemented) router.use(implemented);

  for (const ep of endpoints) {
    const planned: RequestHandler = () => {
      throw AppError.notImplemented(`${ep.method.toUpperCase()} /${module}${ep.path}`);
    };
    router[ep.method](ep.path, authenticate, requireRole(...ep.roles), planned);
  }

  return router;
}
