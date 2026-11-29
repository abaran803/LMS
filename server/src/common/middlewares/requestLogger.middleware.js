/**
 * Per-request logging with pino-http (§8.5).
 *
 * Writes exactly one line per request when the response finishes, and attaches `req.log`
 * (a child of the shared logger carrying the request id) for logging inside the request.
 * `errorHandler` sets `res.err`, so failed requests are logged here with the error, once.
 */
import { pinoHttp } from 'pino-http';

import { HEALTH_PATH } from '#common/constants/index.js';
import logger from '#common/utils/logger.js';

/**
 * Health checks are polled every few seconds by load balancers / orchestrators; logging them
 * would drown out real traffic.
 * @param {import('node:http').IncomingMessage} req
 */
function isHealthCheck(req) {
  const path = req.url.split('?')[0];
  return path === HEALTH_PATH || path.startsWith(`${HEALTH_PATH}/`);
}

/** @type {import('pino-http').HttpLogger} */
const requestLogger = pinoHttp({
  logger,
  // `requestId` has already set `req.id`; pino-http only calls this if it is missing.
  genReqId: (req) => req.id,
  customLogLevel: (_req, res, err) => {
    if (err || res.statusCode >= 500) return 'error';
    if (res.statusCode >= 400) return 'warn';
    return 'info';
  },
  autoLogging: { ignore: isHealthCheck },
});

export default requestLogger;
