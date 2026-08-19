import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ApiError } from '../errors.js';

export const notFoundHandler: RequestHandler = (_request, _response, next) => {
  next(new ApiError(404, 'NOT_FOUND', 'Resource not found'));
};

export const errorHandler: ErrorRequestHandler = (error, _request, response, next) => {
  void next;
  if (error instanceof ApiError) {
    response.status(error.status).json({ success: false, error: { code: error.code, message: error.message } });
    return;
  }
  const databaseError = error as { code?: unknown; detail?: unknown; hint?: unknown; table?: unknown; column?: unknown; constraint?: unknown };
  const safeMetadata = (value: unknown) => {
    if (typeof value !== 'string') return typeof value === 'number' || typeof value === 'boolean' ? value : undefined;
    return value
      .replace(/([a-z][a-z0-9+.-]*:\/\/[^\s:@/]+:)[^\s@/]+@/gi, '$1[REDACTED]@')
      .replace(/([?&](?:api[_-]?key|password|secret|token)=)[^&#\s]*/gi, '$1[REDACTED]')
      .replace(/\b(bearer\s+|api[_-]?key\s*[=:]\s*|password\s*[=:]\s*|secret\s*[=:]\s*|token\s*[=:]\s*)\S+/gi, '$1[REDACTED]');
  };
  const aggregateError = error instanceof AggregateError ? error : undefined;
  console.error('Unhandled API error', {
    name: error instanceof Error ? error.name : 'UnknownError',
    message: safeMetadata(error instanceof Error ? error.message : String(error)),
    code: safeMetadata(databaseError.code),
    detail: safeMetadata(databaseError.detail),
    hint: safeMetadata(databaseError.hint),
    table: safeMetadata(databaseError.table),
    column: safeMetadata(databaseError.column),
    constraint: safeMetadata(databaseError.constraint),
    hasAggregateErrors: aggregateError ? aggregateError.errors.length > 0 : undefined,
    stack: safeMetadata(error instanceof Error ? error.stack : undefined)
  });
  if (aggregateError) {
    for (const innerError of aggregateError.errors) {
      const details = innerError as { code?: unknown; syscall?: unknown; address?: unknown; port?: unknown; family?: unknown };
      console.error('AggregateError inner error', {
        name: innerError instanceof Error ? innerError.name : 'UnknownError',
        code: safeMetadata(details.code),
        syscall: safeMetadata(details.syscall),
        address: safeMetadata(details.address),
        port: safeMetadata(details.port),
        message: safeMetadata(innerError instanceof Error ? innerError.message : String(innerError)),
        family: safeMetadata(details.family)
      });
    }
  }
  response.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' } });
};
