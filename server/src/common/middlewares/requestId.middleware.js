/**
 * Assigns every request an id (§8.5).
 *
 * Reuses an incoming `X-Request-Id` when it is safe to log and echo back, so a request can be
 * traced across services; otherwise generates a UUID. pino-http reuses `req.id` for the request
 * log line, so this middleware must run before it.
 */
import { randomUUID } from 'node:crypto';

import { REQUEST_ID_HEADER, REQUEST_ID_PATTERN } from '#common/constants/index.js';

/** @type {import('express').RequestHandler} */
export default function requestId(req, res, next) {
  const incoming = req.get(REQUEST_ID_HEADER);
  req.id = incoming && REQUEST_ID_PATTERN.test(incoming) ? incoming : randomUUID();
  res.set(REQUEST_ID_HEADER, req.id);
  next();
}
