import type { RequestHandler } from 'express';
import { z, type ZodType } from 'zod';
import { AppError } from '../utils/AppError';

interface Schemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

/**
 * Validates and coerces request parts with Zod. Parsed values replace the raw
 * ones so handlers receive typed, sanitised input.
 */
export const validate =
  (schemas: Schemas): RequestHandler =>
  (req, _res, next) => {
    const errors: Record<string, unknown> = {};
    for (const key of ['params', 'query', 'body'] as const) {
      const schema = schemas[key];
      if (!schema) continue;
      const result = schema.safeParse(req[key]);
      if (result.success) {
        // req.query is a getter in some Express versions; assign defensively.
        Object.defineProperty(req, key, { value: result.data, writable: true, configurable: true });
      } else {
        errors[key] = z.flattenError(result.error);
      }
    }
    if (Object.keys(errors).length) return next(AppError.validation(errors));
    next();
  };
