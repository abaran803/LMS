import axios from 'axios';

import { CLIENT_ERROR_CODES, ERROR_CODES } from '@constants/errorCodes.js';

const MESSAGES = Object.freeze({
  NETWORK: 'Cannot reach the server. Check your connection and try again.',
  TIMEOUT: 'The server took too long to respond. Please try again.',
  CANCELLED: 'The request was cancelled.',
  UNKNOWN: 'Something went wrong. Please try again.',
});

/**
 * The one error type the HTTP client rejects with, whatever went wrong: an error response from
 * the API (its `{ success: false, error, requestId }` envelope), no response at all (network,
 * timeout, cancelled) or a bug. Mirrors the server's `ApiError`.
 *
 * - `status`: the HTTP status, or `0` when no response arrived.
 * - `code`: one of `ERROR_CODES` (from the server) or `CLIENT_ERROR_CODES`.
 * - `message`: safe to show to the user.
 * - `details`: extra info from the server, e.g. validation `[{ location, field, message }]`.
 * - `requestId`: the server's request id, for support and log lookup.
 */
export default class ApiError extends Error {
  constructor(status, code, message, { details, requestId, cause } = {}) {
    super(message, cause === undefined ? undefined : { cause });
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }

  /** Converts anything a request can throw into an `ApiError`. */
  static from = (error) => {
    if (error instanceof ApiError) return error;

    if (axios.isCancel(error)) {
      return new ApiError(0, CLIENT_ERROR_CODES.CANCELLED, MESSAGES.CANCELLED, { cause: error });
    }

    if (!axios.isAxiosError(error)) {
      return new ApiError(0, CLIENT_ERROR_CODES.UNKNOWN_ERROR, MESSAGES.UNKNOWN, { cause: error });
    }

    const { response } = error;
    if (!response) {
      const isTimeout = error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT';
      return isTimeout
        ? new ApiError(0, CLIENT_ERROR_CODES.TIMEOUT, MESSAGES.TIMEOUT, { cause: error })
        : new ApiError(0, CLIENT_ERROR_CODES.NETWORK_ERROR, MESSAGES.NETWORK, { cause: error });
    }

    // A response without our envelope, e.g. a proxy's HTML 502 page.
    const body = response.data;
    if (!body?.error) {
      const code =
        response.status >= 500 ? ERROR_CODES.INTERNAL_ERROR : CLIENT_ERROR_CODES.UNKNOWN_ERROR;
      return new ApiError(response.status, code, MESSAGES.UNKNOWN, { cause: error });
    }

    return new ApiError(
      response.status,
      body.error.code ?? CLIENT_ERROR_CODES.UNKNOWN_ERROR,
      body.error.message ?? MESSAGES.UNKNOWN,
      { details: body.error.details, requestId: body.requestId, cause: error },
    );
  };
}
