import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { getHealth } from './health.service';

export const healthRouter = Router();

/** GET /api/v1/health — 200 when the DB is reachable, 503 otherwise. */
healthRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    const health = await getHealth();
    res
      .status(health.status === 'ok' ? 200 : 503)
      .json({ success: health.status === 'ok', data: health });
  }),
);
