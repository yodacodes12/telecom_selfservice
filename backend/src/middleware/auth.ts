import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { config } from '../config/env';
import { ROLES, roleHasPermission, type Permission, type Role } from '../config/permissions';
import { AppError } from '../utils/AppError';

const tokenPayloadSchema = z.object({
  sub: z.string(),
  email: z.string(),
  role: z.enum(ROLES),
  customerId: z.string().nullable().optional(),
});

/** Requires a valid `Authorization: Bearer <jwt>` header and attaches req.user. */
export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return next(AppError.unauthorized());

  try {
    const decoded = jwt.verify(header.slice(7), config.jwt.secret, { algorithms: ['HS256'] });
    const payload = tokenPayloadSchema.parse(decoded);
    req.user = {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
      customerId: payload.customerId,
    };
    next();
  } catch {
    next(AppError.unauthorized('Invalid or expired token'));
  }
};

/** Allows the request only when the authenticated user has one of the given roles. */
export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) return next(AppError.unauthorized());
    if (!roles.includes(req.user.role)) return next(AppError.forbidden());
    next();
  };

/** Allows the request only when the user's role grants every listed permission. */
export const requirePermission =
  (...permissions: Permission[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) return next(AppError.unauthorized());
    const allowed = permissions.every((p) => roleHasPermission(req.user!.role, p));
    if (!allowed) return next(AppError.forbidden());
    next();
  };
