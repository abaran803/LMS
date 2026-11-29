/**
 * Global error handler (§8.2). Registered last, after `notFound`.
 *
 * Turns every error into an `ApiError`, sends the error envelope (§8.3) and sets `res.err` so
 * pino-http logs the error on the request's single log line. It never logs by itself.
 */
import { ERROR_CODES, HTTP_STATUS } from '#common/constants/index.js';
import ApiError from '#common/utils/ApiError.js';
import config from '#config/index.js';

const MESSAGES = Object.freeze({
  MALFORMED_JSON: 'Malformed JSON body',
  PAYLOAD_TOO_LARGE: 'Request body is too large',
  INTERNAL: 'Internal server error',
  UNIQUE: 'Resource already exists',
  FOREIGN_KEY: 'Operation conflicts with a related resource',
  RECORD_NOT_FOUND: 'Resource not found',
  VALUE_TOO_LONG: 'A value is too long for its field',
  MALFORMED_DATA: 'Malformed id or data',
});

// Prisma errors are matched by `name` instead of `instanceof`, so this file does not depend on
// where the generated Prisma client lives (and works before it exists).
const PRISMA_KNOWN_REQUEST_ERROR = 'PrismaClientKnownRequestError';
const PRISMA_RAW_QUERY_FAILED = 'P2010';

/** @type {Readonly<Record<string, [number, string, string]>>} [status, code, message] */
const PRISMA_CODE_MAP = Object.freeze({
  P2002: [HTTP_STATUS.CONFLICT, ERROR_CODES.CONFLICT, MESSAGES.UNIQUE],
  P2003: [HTTP_STATUS.CONFLICT, ERROR_CODES.CONFLICT, MESSAGES.FOREIGN_KEY],
  P2025: [HTTP_STATUS.NOT_FOUND, ERROR_CODES.NOT_FOUND, MESSAGES.RECORD_NOT_FOUND],
  P2000: [HTTP_STATUS.BAD_REQUEST, ERROR_CODES.BAD_REQUEST, MESSAGES.VALUE_TOO_LONG],
  P2023: [HTTP_STATUS.BAD_REQUEST, ERROR_CODES.BAD_REQUEST, MESSAGES.MALFORMED_DATA],
});

/** Postgres SQLSTATE codes for failed raw queries (`P2010`, `meta.code`). */
const POSTGRES_CODE_MAP = Object.freeze({
  23505: PRISMA_CODE_MAP.P2002, // unique_violation
  23503: PRISMA_CODE_MAP.P2003, // foreign_key_violation
  23502: [HTTP_STATUS.BAD_REQUEST, ERROR_CODES.BAD_REQUEST, MESSAGES.MALFORMED_DATA], // not_null_violation
  '22P02': PRISMA_CODE_MAP.P2023, // invalid_text_representation
});

/** body-parser `err.type` values (§8.2). */
const BODY_PARSER_MAP = Object.freeze({
  'entity.parse.failed': [
    HTTP_STATUS.BAD_REQUEST,
    ERROR_CODES.BAD_REQUEST,
    MESSAGES.MALFORMED_JSON,
  ],
  'entity.too.large': [
    HTTP_STATUS.PAYLOAD_TOO_LARGE,
    ERROR_CODES.PAYLOAD_TOO_LARGE,
    MESSAGES.PAYLOAD_TOO_LARGE,
  ],
});

/**
 * @param {any} err
 * @returns {[number, string, string] | undefined}
 */
function mapKnownError(err) {
  if (err?.name === PRISMA_KNOWN_REQUEST_ERROR) {
    if (err.code === PRISMA_RAW_QUERY_FAILED) return POSTGRES_CODE_MAP[err.meta?.code];
    return PRISMA_CODE_MAP[err.code];
  }
  if (typeof err?.type === 'string') return BODY_PARSER_MAP[err.type];
  return undefined;
}

/**
 * Anything that is not mapped (including `PrismaClientValidationError`, a programming error)
 * becomes a masked 500 with the original error kept as `cause`.
 * @param {unknown} err
 * @returns {ApiError}
 */
function toApiError(err) {
  if (err instanceof ApiError) return err;

  const mapped = mapKnownError(err);
  if (mapped) {
    const [statusCode, code, message] = mapped;
    return new ApiError(statusCode, message, { code, cause: err });
  }

  // Other client errors raised by express / body-parser (http-errors with `expose: true`),
  // e.g. 415 unsupported charset, are the client's fault, not ours.
  const status = /** @type {any} */ (err)?.status;
  if (/** @type {any} */ (err)?.expose === true && status >= 400 && status < 500) {
    return new ApiError(status, /** @type {Error} */ (err).message, {
      code: ERROR_CODES.BAD_REQUEST,
      cause: err,
    });
  }

  return ApiError.internal(MESSAGES.INTERNAL, err);
}

/** @type {import('express').ErrorRequestHandler} */
export default function errorHandler(err, req, res, next) {
  // The response is already streaming; express's default handler closes the connection.
  if (res.headersSent) return next(err);

  const apiError = toApiError(err);
  const isServerError = apiError.statusCode >= HTTP_STATUS.INTERNAL_SERVER_ERROR;

  // Picked up by pino-http for the request log line (with `cause` and its stack).
  res.err = apiError;

  const error = {
    code: apiError.code,
    // A non-operational error's message may contain internals, so it is never sent.
    message: apiError.isOperational ? apiError.message : MESSAGES.INTERNAL,
  };
  if (apiError.details !== undefined) error.details = apiError.details;
  if (isServerError && !config.isProduction) {
    error.stack = apiError.cause instanceof Error ? apiError.cause.stack : apiError.stack;
  }

  return res.status(apiError.statusCode).json({ success: false, error, requestId: req.id });
}
