/**
 * Builds the success envelope (§8.3): `{ success: true, message, data, meta? }`.
 *
 * Controllers respond only through these methods so every success response has the same shape.
 * Errors are not sent from here; they are thrown as `ApiError` and shaped by `errorHandler`.
 */
import { HTTP_STATUS } from '#common/constants/index.js';

const DEFAULT_MESSAGES = Object.freeze({
  OK: 'Request successful',
  CREATED: 'Resource created successfully',
});

/**
 * @typedef {object} SendOptions
 * @property {number} [statusCode] Defaults to 200.
 * @property {string} [message]
 * @property {unknown} [data] Defaults to `null`, so `data` is always present in the body.
 * @property {Record<string, unknown>} [meta] e.g. pagination; left out of the body when absent.
 */

export default class ApiResponse {
  /**
   * @param {import('express').Response} res
   * @param {SendOptions} [options]
   */
  static send(
    res,
    { statusCode = HTTP_STATUS.OK, message = DEFAULT_MESSAGES.OK, data = null, meta } = {},
  ) {
    const body = { success: true, message, data };
    if (meta !== undefined) body.meta = meta;
    return res.status(statusCode).json(body);
  }

  /**
   * 200 with data.
   * @param {import('express').Response} res
   * @param {unknown} data
   * @param {string} [message]
   * @param {Record<string, unknown>} [meta]
   */
  static ok(res, data, message = DEFAULT_MESSAGES.OK, meta) {
    return ApiResponse.send(res, { statusCode: HTTP_STATUS.OK, message, data, meta });
  }

  /**
   * 201 with the created resource.
   * @param {import('express').Response} res
   * @param {unknown} data
   * @param {string} [message]
   */
  static created(res, data, message = DEFAULT_MESSAGES.CREATED) {
    return ApiResponse.send(res, { statusCode: HTTP_STATUS.CREATED, message, data });
  }

  /**
   * 204 with no body (e.g. DELETE, §10).
   * @param {import('express').Response} res
   */
  static noContent(res) {
    return res.status(HTTP_STATUS.NO_CONTENT).end();
  }
}
