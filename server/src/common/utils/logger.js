/**
 * Application logger (pino).
 *
 * One shared instance. Every line is JSON with `level`, ISO `time`, `service` and `env`.
 * Pretty-printing is not done here: in dev the output is piped through `pino-pretty`, so the
 * process itself always writes plain JSON (§8.5).
 *
 * Use `req.log` inside a request (it carries the request id); use this logger elsewhere.
 */
import pino from 'pino';

import { SERVICE_NAME } from '#common/constants/index.js';
import config from '#config/index.js';

const SENSITIVE_KEYS = Object.freeze([
  'authorization',
  'cookie',
  'password',
  'passwordHash',
  'password_hash',
  'token',
  'accessToken',
  'refreshToken',
]);

// pino's `*` wildcard matches exactly one level, so each key is covered at the top level and
// up to two levels deep (e.g. `user.password`, `req.body.password`, `req.headers.cookie`).
const REDACT_PATHS = Object.freeze([
  ...SENSITIVE_KEYS,
  ...SENSITIVE_KEYS.map((key) => `*.${key}`),
  ...SENSITIVE_KEYS.map((key) => `*.*.${key}`),
  'res.headers["set-cookie"]',
]);

const logger = pino({
  // Tests stay quiet regardless of LOG_LEVEL so test output is not drowned in request logs.
  level: config.isTest ? 'silent' : config.log.level,
  base: { service: SERVICE_NAME, env: config.env },
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: {
    // Log the level as a label ("info") instead of pino's default number (30).
    level: (label) => ({ level: label }),
  },
  redact: { paths: [...REDACT_PATHS], censor: '[REDACTED]' },
});

export default logger;
