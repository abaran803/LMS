/**
 * OpenAPI pieces shared by every module's docs: the `components` (security scheme, error and
 * pagination schemas, headers) and the error cases raised by the common middlewares
 * (`authenticate`, `authorize`, rate limiters, body parsers, `errorHandler`).
 *
 * Messages mirror the code that sends them. When one of those messages or codes changes, change
 * it here too.
 */
import {
  AUTH_MESSAGES,
  BEARER_SECURITY_SCHEME,
  ERROR_CODES,
  HTTP_STATUS,
  PAGINATION,
  REQUEST_ID_HEADER,
} from '#common/constants/index.js';

import { errorCase } from './openapi.helper.js';

// ---------------------------------------------------------------------------------------------
// Components
// ---------------------------------------------------------------------------------------------

/** Merged into the document's `components`; module docs add their own `schemas`. */
export const COMMON_COMPONENTS = Object.freeze({
  securitySchemes: {
    [BEARER_SECURITY_SCHEME]: {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      description:
        'The `accessToken` from `POST /auth/login`, `POST /auth/register` or `POST /auth/refresh` ' +
        '(paste the token only, without `Bearer`). Expires after `JWT_ACCESS_EXPIRES_IN` ' +
        '(default 15 min): then call `/auth/refresh`.',
    },
  },
  headers: {
    RequestId: {
      description: `Request id (\`${REQUEST_ID_HEADER}\`): the incoming one if valid (\`^[\\w-]{1,128}$\`), else a new UUID. Quote it in bug reports.`,
      schema: { type: 'string', example: '3f0c9a52-7d1e-4b8a-9c61-2e5f4d8b7a10' },
    },
    RateLimit: {
      description: 'IETF draft-8 rate limit state, e.g. `"api";r=0;t=540`.',
      schema: { type: 'string' },
    },
    RateLimitPolicy: {
      description: 'IETF draft-8 rate limit policy, e.g. `"api";q=300;w=900`.',
      schema: { type: 'string' },
    },
  },
  schemas: {
    ValidationErrorDetail: {
      type: 'object',
      required: ['location', 'field', 'message'],
      properties: {
        location: { type: 'string', enum: ['params', 'query', 'body'] },
        field: { type: 'string', description: 'Dotted path of the field.', example: 'email' },
        message: { type: 'string', example: 'email must be a valid email' },
      },
    },
    ErrorResponse: {
      type: 'object',
      required: ['success', 'error', 'requestId'],
      properties: {
        success: { type: 'boolean', enum: [false] },
        error: {
          type: 'object',
          required: ['code', 'message'],
          properties: {
            code: {
              type: 'string',
              enum: Object.values(ERROR_CODES),
              description: 'Stable, machine-readable. Branch on this, never on `message`.',
            },
            message: { type: 'string', description: 'Human-readable, may change.' },
            details: {
              description:
                '`VALIDATION_ERROR`: array of `ValidationErrorDetail`. Some other errors: an ' +
                'object (e.g. `{ deadline }`, `{ checks }`). Absent otherwise.',
              oneOf: [
                { type: 'array', items: { $ref: '#/components/schemas/ValidationErrorDetail' } },
                { type: 'object', additionalProperties: true },
              ],
            },
            stack: {
              type: 'string',
              description: 'Only on 5xx errors outside production.',
            },
          },
        },
        requestId: { type: 'string', example: '3f0c9a52-7d1e-4b8a-9c61-2e5f4d8b7a10' },
      },
    },
    PaginationMeta: {
      type: 'object',
      required: ['page', 'limit', 'total', 'totalPages', 'hasNextPage', 'hasPrevPage'],
      properties: {
        page: { type: 'integer', minimum: 1, example: PAGINATION.DEFAULT_PAGE },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: PAGINATION.MAX_LIMIT,
          example: PAGINATION.DEFAULT_LIMIT,
        },
        total: { type: 'integer', minimum: 0, example: 42 },
        totalPages: { type: 'integer', minimum: 0, example: 3 },
        hasNextPage: { type: 'boolean', example: true },
        hasPrevPage: { type: 'boolean', example: false },
      },
    },
  },
});

// ---------------------------------------------------------------------------------------------
// Error cases raised outside the modules
// ---------------------------------------------------------------------------------------------

/** Single error cases from the common middlewares. */
export const COMMON_ERRORS = Object.freeze({
  TOKEN_MISSING: errorCase(
    HTTP_STATUS.UNAUTHORIZED,
    ERROR_CODES.UNAUTHORIZED,
    AUTH_MESSAGES.TOKEN_MISSING,
    'No `Authorization` header',
  ),
  TOKEN_INVALID: errorCase(
    HTTP_STATUS.UNAUTHORIZED,
    ERROR_CODES.TOKEN_INVALID,
    AUTH_MESSAGES.TOKEN_INVALID,
    'Malformed header, bad signature or not an access token',
  ),
  TOKEN_EXPIRED: errorCase(
    HTTP_STATUS.UNAUTHORIZED,
    ERROR_CODES.TOKEN_EXPIRED,
    AUTH_MESSAGES.TOKEN_EXPIRED,
    'Access token expired: call `/auth/refresh`',
  ),
  EMAIL_NOT_VERIFIED: errorCase(
    HTTP_STATUS.FORBIDDEN,
    ERROR_CODES.EMAIL_NOT_VERIFIED,
    AUTH_MESSAGES.EMAIL_NOT_VERIFIED,
    'Access token of an unverified account',
  ),
  // ApiError.forbidden() default message.
  NOT_ADMIN: errorCase(
    HTTP_STATUS.FORBIDDEN,
    ERROR_CODES.FORBIDDEN,
    'You do not have permission to perform this action',
    'Account is not an admin',
  ),
  // rateLimiter.middleware.js messages.
  API_RATE_LIMITED: errorCase(
    HTTP_STATUS.TOO_MANY_REQUESTS,
    ERROR_CODES.RATE_LIMITED,
    'Too many requests, please try again later',
    'Global API limit per IP (`RATE_LIMIT_MAX` per `RATE_LIMIT_WINDOW_MS`)',
  ),
  AUTH_RATE_LIMITED: errorCase(
    HTTP_STATUS.TOO_MANY_REQUESTS,
    ERROR_CODES.RATE_LIMITED,
    'Too many attempts, please try again later',
    'Credential route limit: 10 per 15 minutes per IP',
  ),
  // errorHandler.middleware.js messages.
  MALFORMED_JSON: errorCase(
    HTTP_STATUS.BAD_REQUEST,
    ERROR_CODES.BAD_REQUEST,
    'Malformed JSON body',
    'Body is not valid JSON',
  ),
  PAYLOAD_TOO_LARGE: errorCase(
    HTTP_STATUS.PAYLOAD_TOO_LARGE,
    ERROR_CODES.PAYLOAD_TOO_LARGE,
    'Request body is too large',
    'Body over 1mb',
  ),
  INTERNAL: errorCase(
    HTTP_STATUS.INTERNAL_SERVER_ERROR,
    ERROR_CODES.INTERNAL_ERROR,
    'Internal server error',
    'Unexpected failure (message always masked)',
  ),
});

/** Every route under `API_PREFIX`: the global limiter and unexpected failures. */
export const API_ERRORS = Object.freeze([COMMON_ERRORS.API_RATE_LIMITED, COMMON_ERRORS.INTERNAL]);

/** Routes with `authRateLimiter` (on top of the global limiter). */
export const AUTH_LIMITED_API_ERRORS = Object.freeze([
  COMMON_ERRORS.AUTH_RATE_LIMITED,
  ...API_ERRORS,
]);

/** Routes that read a body. */
export const BODY_ERRORS = Object.freeze([
  COMMON_ERRORS.MALFORMED_JSON,
  COMMON_ERRORS.PAYLOAD_TOO_LARGE,
]);

/** `authenticateAllowUnverified`. */
export const TOKEN_ERRORS = Object.freeze([
  COMMON_ERRORS.TOKEN_MISSING,
  COMMON_ERRORS.TOKEN_INVALID,
  COMMON_ERRORS.TOKEN_EXPIRED,
]);

/** `authenticate` (verified accounts only). */
export const VERIFIED_TOKEN_ERRORS = Object.freeze([
  ...TOKEN_ERRORS,
  COMMON_ERRORS.EMAIL_NOT_VERIFIED,
]);

/** `authenticate` + `authorize(ACCOUNT_TYPES.ADMIN)`. */
export const ADMIN_TOKEN_ERRORS = Object.freeze([
  ...VERIFIED_TOKEN_ERRORS,
  COMMON_ERRORS.NOT_ADMIN,
]);
