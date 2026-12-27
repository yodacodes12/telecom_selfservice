export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }

  static badRequest(message = 'Bad request', details?: unknown) {
    return new AppError(400, 'BAD_REQUEST', message, details);
  }
  static validation(details: unknown) {
    return new AppError(422, 'VALIDATION_ERROR', 'Request validation failed', details);
  }
  static unauthorized(message = 'Authentication required') {
    return new AppError(401, 'UNAUTHORIZED', message);
  }
  static forbidden(message = 'You do not have permission to perform this action') {
    return new AppError(403, 'FORBIDDEN', message);
  }
  static notFound(message = 'Resource not found') {
    return new AppError(404, 'NOT_FOUND', message);
  }
  static conflict(message = 'Resource already exists', details?: unknown) {
    return new AppError(409, 'CONFLICT', message, details);
  }
  static notImplemented(feature: string) {
    return new AppError(501, 'NOT_IMPLEMENTED', `${feature} is planned for a later phase`);
  }
}
