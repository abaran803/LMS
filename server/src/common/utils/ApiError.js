/**
 * The one error type the API sends to clients (§6.2).
 *
 * Services throw it through the static factories; the global `errorHandler` converts every other
 * error into one. `cause` is for logs only and is never put in a response.
 */
import { ERROR_CODES, HTTP_STATUS } from '#common/constants/index.js';

const DEFAULT_MESSAGES = Object.freeze({
  BAD_REQUEST: 'Bad request',
  VALIDATION: 'Validation failed',
  UNAUTHORIZED: 'Authentication required',
  FORBIDDEN: 'You do not have permission to perform this action',
  NOT_FOUND: 'Resource not found',
  CONFLICT: 'Resource already exists',
  INTERNAL: 'Internal server error',
});

/**
 * @typedef {object} ApiErrorOptions
 * @property {string} [code] One of `ERROR_CODES`. Defaults to `INTERNAL_ERROR`.
 * @property {unknown} [details] Extra client-safe info, e.g. validation `details[]`.
 * @property {unknown} [cause] The original error. Logged, never sent.
 * @property {boolean} [isOperational] `false` for bugs / unexpected failures.
 */

export default class ApiError extends Error {
  /**
   * @param {number} statusCode HTTP status from `HTTP_STATUS`.
   * @param {string} message Client-safe message.
   * @param {ApiErrorOptions} [options]
   */
  constructor(statusCode, message, { code, details, cause, isOperational = true } = {}) {
    // Native `cause` keeps the original error and its stack attached for the logger.
    super(message, cause === undefined ? undefined : { cause });
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code ?? ERROR_CODES.INTERNAL_ERROR;
    this.details = details;
    this.isOperational = isOperational;
  }

  /**
   * 400: the request is malformed.
   * @param {string} [message]
   * @param {unknown} [details]
   */
  static badRequest(message = DEFAULT_MESSAGES.BAD_REQUEST, details) {
    return new ApiError(HTTP_STATUS.BAD_REQUEST, message, {
      code: ERROR_CODES.BAD_REQUEST,
      details,
    });
  }

  /**
   * 422: input failed validation.
   * @param {Array<{ location: string, field: string, message: string }>} details
   * @param {string} [message]
   */
  static validation(details, message = DEFAULT_MESSAGES.VALIDATION) {
    return new ApiError(HTTP_STATUS.UNPROCESSABLE_ENTITY, message, {
      code: ERROR_CODES.VALIDATION_ERROR,
      details,
    });
  }

  /**
   * 401: not authenticated. `code` lets auth send a more specific code (e.g. `TOKEN_EXPIRED`).
   * @param {string} [message]
   * @param {string} [code]
   */
  static unauthorized(message = DEFAULT_MESSAGES.UNAUTHORIZED, code = ERROR_CODES.UNAUTHORIZED) {
    return new ApiError(HTTP_STATUS.UNAUTHORIZED, message, { code });
  }

  /**
   * 403: authenticated but not allowed.
   * @param {string} [message]
   */
  static forbidden(message = DEFAULT_MESSAGES.FORBIDDEN) {
    return new ApiError(HTTP_STATUS.FORBIDDEN, message, { code: ERROR_CODES.FORBIDDEN });
  }

  /**
   * 404: the resource (or route) does not exist.
   * @param {string} [message]
   */
  static notFound(message = DEFAULT_MESSAGES.NOT_FOUND) {
    return new ApiError(HTTP_STATUS.NOT_FOUND, message, { code: ERROR_CODES.NOT_FOUND });
  }

  /**
   * 409: conflicts with the current state, e.g. a duplicate unique value.
   * @param {string} [message]
   * @param {unknown} [details]
   */
  static conflict(message = DEFAULT_MESSAGES.CONFLICT, code = ERROR_CODES.CONFLICT, details) {
    return new ApiError(HTTP_STATUS.CONFLICT, message, { code, details });
  }

  /**
   * 500: an unexpected failure. Marked non-operational so the handler masks the message in
   * the response and logs `cause`.
   * @param {string} [message]
   * @param {unknown} [cause]
   */
  static internal(message = DEFAULT_MESSAGES.INTERNAL, cause) {
    return new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, message, {
      code: ERROR_CODES.INTERNAL_ERROR,
      cause,
      isOperational: false,
    });
  }
}
