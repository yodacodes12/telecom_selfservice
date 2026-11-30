import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { AppError } from '../../utils/AppError';
import * as controller from './auth.controller';
import { loginSchema } from './auth.schemas';

export const authRouter = Router();

authRouter.post('/login', validate({ body: loginSchema }), asyncHandler(controller.login));
authRouter.get('/me', authenticate, asyncHandler(controller.me));

// Planned (Phase 2): OTP-based customer login with expiry and lockout.
authRouter.post('/otp/request', () => {
  throw AppError.notImplemented('OTP request');
});
authRouter.post('/otp/verify', () => {
  throw AppError.notImplemented('OTP verification');
});
authRouter.post('/logout', authenticate, (_req, res) => {
  // Stateless JWT: the client discards the token. Server-side revocation comes later.
  res.status(204).end();
});
