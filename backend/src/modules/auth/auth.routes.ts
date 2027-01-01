import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { config } from '../../config/env';
import { AppError } from '../../utils/AppError';
import { ok } from '../../utils/response';
import { publicRequest, accountRequest, requestCode, verifyCode, proof } from './otp';
import * as controller from './auth.controller';
import { loginSchema } from './auth.schemas';

export const authRouter = Router();

authRouter.post('/login', validate({ body: loginSchema }), asyncHandler(controller.login));
authRouter.get('/me', authenticate, asyncHandler(controller.me));

// A demo code is a credential. Never expose it to LAN clients.
authRouter.use(['/otp', '/account'], (req, _res, next) => {
  if (
    !config.isProduction &&
    process.env.SHOW_DEMO_OTP === 'true' &&
    !process.env.SMS_WEBHOOK_URL &&
    !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress ?? '')
  )
    return next(AppError.forbidden());
  next();
});
authRouter.post(
  '/otp/request',
  validate({ body: publicRequest }),
  asyncHandler(async (req, res) => {
    ok(res.set('Cache-Control', 'no-store'), await requestCode(req.body));
  }),
);
authRouter.post(
  '/otp/verify',
  validate({ body: proof }),
  asyncHandler(async (req, res) => {
    ok(res.set('Cache-Control', 'no-store'), await verifyCode(req.body));
  }),
);
authRouter.use('/account', authenticate, requireRole('CUSTOMER'), (req, _res, next) => {
  if (!req.user?.customerId) return next(AppError.forbidden());
  next();
});
authRouter.post(
  '/account/request',
  validate({ body: accountRequest }),
  asyncHandler(async (req, res) => {
    ok(res.set('Cache-Control', 'no-store'), await requestCode(req.body, req.user!.customerId!));
  }),
);
authRouter.post(
  '/account/verify',
  validate({ body: proof }),
  asyncHandler(async (req, res) => {
    ok(res, await verifyCode(req.body, req.user!.customerId!));
  }),
);
authRouter.post('/logout', authenticate, (_req, res) => {
  // Stateless JWT: the client discards the token. Server-side revocation comes later.
  res.status(204).end();
});
