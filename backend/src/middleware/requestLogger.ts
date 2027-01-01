import { randomUUID } from 'node:crypto';
import pinoHttp from 'pino-http';
import { config } from '../config/env';
import { logger } from '../config/logger';

export const requestLogger = pinoHttp({
  logger,
  ...(config.env === 'development'
    ? {
        quietResLogger: true,
        customSuccessObject: () => ({}),
        customErrorObject: () => ({}),
        customSuccessMessage: (req, res, ms) =>
          `${req.method} ${req.url?.split('?')[0]} ${res.statusCode} · ${ms} ms`,
        customErrorMessage: (req, res, err) =>
          `${req.method} ${req.url?.split('?')[0]} ${res.statusCode} · ${err.message}`,
      }
    : {}),
  genReqId: (req, res) => {
    const existing = req.headers['x-request-id'];
    const id = typeof existing === 'string' && existing ? existing : randomUUID();
    res.setHeader('x-request-id', id);
    return id;
  },
  customLogLevel: (_req, res, err) =>
    err || res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info',
  autoLogging: { ignore: (req) => req.url === '/api/v1/health' },
});
