import type { ErrorRequestHandler, RequestHandler } from 'express';
import { Prisma } from '@prisma/client';
import { z, ZodError } from 'zod';
import { config } from '../config/env';
import { logger } from '../config/logger';
import { AppError } from '../utils/AppError';

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(AppError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
};

/** Converts any thrown error into the standard error envelope. */
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  let appError: AppError;

  if (err instanceof AppError) {
    appError = err;
  } else if (err instanceof ZodError) {
    appError = AppError.validation(z.flattenError(err));
  } else if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
    appError = AppError.notFound();
  } else if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
    appError = new AppError(409, 'CONFLICT', 'A record with these details already exists');
  } else if (err?.type === 'entity.parse.failed') {
    appError = AppError.badRequest('Malformed JSON body');
  } else {
    appError = new AppError(500, 'INTERNAL_ERROR', 'An unexpected error occurred');
  }

  if (appError.statusCode >= 500) {
    logger.error({ err, path: req.originalUrl }, 'Unhandled error');
  }

  res.status(appError.statusCode).json({
    success: false,
    error: {
      code: appError.code,
      message: appError.message,
      ...(appError.details !== undefined ? { details: appError.details } : {}),
      ...(!config.isProduction && appError.statusCode >= 500 && err instanceof Error
        ? { stack: err.stack }
        : {}),
    },
  });
};
