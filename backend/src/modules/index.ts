import { Router } from 'express';
import { addonsRouter } from './addons/addons.routes';
import { adminRouter } from './admin/admin.routes';
import { agentsRouter } from './agents/agents.routes';
import { authRouter } from './auth/auth.routes';
import { billingRouter } from './billing/billing.routes';
import { connectionsRouter } from './connections/connections.routes';
import { customersRouter } from './customers/customers.routes';
import { healthRouter } from './health/health.routes';
import { notificationsRouter } from './notifications/notifications.routes';
import { paymentsRouter } from './payments/payments.routes';
import { plansRouter } from './plans/plans.routes';
import { ticketsRouter } from './tickets/tickets.routes';
import { usageRouter } from './usage/usage.routes';

/** Mounts every feature module under the API prefix (see app.ts). */
export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/customers', customersRouter);
apiRouter.use('/connections', connectionsRouter);
apiRouter.use('/plans', plansRouter);
apiRouter.use('/usage', usageRouter);
apiRouter.use('/billing', billingRouter);
apiRouter.use('/payments', paymentsRouter);
apiRouter.use('/addons', addonsRouter);
apiRouter.use('/tickets', ticketsRouter);
apiRouter.use('/agents', agentsRouter);
apiRouter.use('/admin', adminRouter);
apiRouter.use('/notifications', notificationsRouter);
