/**
 * Application configuration.
 *
 * The ONLY module that reads `process.env`. Loads `.env` (if present), validates every variable
 * with joi and exits the process on invalid config (fail fast). Everything else imports the
 * frozen `config` object from here.
 */
import process from 'node:process';

import dotenv from 'dotenv';
import Joi from 'joi';

import { MAIL_PROVIDERS, MAIL_PROVIDER_VALUES } from '#common/constants/mail.constants.js';
import { PAYMENT_PROVIDERS } from '#common/constants/payment.constants.js';

// Variables already set in the environment win over `.env` (dotenv never overrides).
dotenv.config({ quiet: true });

/**
 * Parses `CORS_ORIGINS` (comma-separated) into an array of exact origins such as
 * `https://app.example.com`. Each entry must be a bare http(s) origin: no path, no trailing `/`,
 * and never `*` (§11).
 */
const corsOrigins = Joi.string()
  .allow('')
  .default('')
  .custom((value, helpers) => {
    const origins = value
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);

    for (const origin of origins) {
      let parsed;
      try {
        parsed = new URL(origin);
      } catch {
        return helpers.error('cors.origin', { origin });
      }
      const isHttp = parsed.protocol === 'http:' || parsed.protocol === 'https:';
      if (!isHttp || parsed.origin !== origin) return helpers.error('cors.origin', { origin });
    }
    return origins;
  })
  .messages({
    'cors.origin':
      '"CORS_ORIGINS" entry "{#origin}" must be an http(s) origin like https://app.example.com (no path, no trailing "/", no "*")',
  });

/**
 * Base URL of the web client, used to build the links in emails (`<CLIENT_URL>/verify-email?…`).
 * An http(s) URL with an optional path and no trailing `/`, query or fragment.
 */
const clientUrl = Joi.string()
  .uri({ scheme: ['http', 'https'] })
  .pattern(/^[^?#]*[^/?#]$/)
  .default('http://localhost:5173')
  .messages({
    'string.pattern.base': '"CLIENT_URL" must not end with "/" or contain a query or fragment',
  });

const envSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  PORT: Joi.number().port().default(3000),
  API_PREFIX: Joi.string()
    .pattern(/^\/[\w\-/]*[\w-]$/)
    .default('/api/v1')
    .messages({ 'string.pattern.base': '"API_PREFIX" must start with "/" and not end with "/"' }),
  LOG_LEVEL: Joi.string()
    .valid('fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent')
    .default('info'),
  CORS_ORIGINS: corsOrigins,
  // Reverse proxies in front of the API that add to X-Forwarded-For, so `req.ip` (and the rate
  // limiter) sees the client, not a proxy (§11). 1 = one proxy (the client's nginx); 2 = an edge
  // proxy (e.g. Caddy) in front of that nginx. Too high lets clients spoof their IP; too low makes
  // every client share the proxy's IP. 0 = the API is reached directly.
  TRUST_PROXY_HOPS: Joi.number().integer().min(0).max(10).default(1),
  // Swagger UI at `/docs`. On by default except in production, where the docs would advertise
  // every endpoint and field to anyone. Empty counts as unset (the default applies).
  API_DOCS_ENABLED: Joi.boolean()
    .empty('')
    .when('NODE_ENV', {
      is: 'production',
      then: Joi.boolean().default(false),
      otherwise: Joi.boolean().default(true),
    }),
  // Holds the DB password, so it has no default (§8.1).
  DATABASE_URL: Joi.string()
    .uri({ scheme: ['postgres', 'postgresql'] })
    .required()
    .messages({
      'string.uriCustomScheme': '"DATABASE_URL" must be a postgres:// or postgresql:// URL',
    }),
  DB_POOL_MAX: Joi.number().integer().min(1).max(100).default(10),
  DB_SSL: Joi.boolean().default(false),
  RATE_LIMIT_WINDOW_MS: Joi.number()
    .integer()
    .min(1000)
    .max(24 * 60 * 60 * 1000)
    .default(15 * 60 * 1000),
  RATE_LIMIT_MAX: Joi.number().integer().min(1).max(100_000).default(300),
  // JWT secrets have no defaults and must differ, so an access token can never pass as a
  // refresh token (or the other way round) even if the `type` claim check were skipped (§8.1).
  JWT_ACCESS_SECRET: Joi.string().min(32).required(),
  JWT_REFRESH_SECRET: Joi.string()
    .min(32)
    .required()
    .invalid(Joi.ref('JWT_ACCESS_SECRET'))
    .messages({ 'any.invalid': '"JWT_REFRESH_SECRET" must differ from "JWT_ACCESS_SECRET"' }),
  // Lifetimes in seconds (the API also reports `expiresIn` in seconds).
  JWT_ACCESS_EXPIRES_IN: Joi.number()
    .integer()
    .min(60)
    .max(24 * 60 * 60)
    .default(15 * 60),
  JWT_REFRESH_EXPIRES_IN: Joi.number()
    .integer()
    .min(60 * 60)
    .max(90 * 24 * 60 * 60)
    .default(7 * 24 * 60 * 60),
  // 4 is only acceptable in tests (fast); production should stay at 10 or more.
  BCRYPT_SALT_ROUNDS: Joi.number().integer().min(4).max(15).default(12),
  // Dev admin created by `npm run db:seed`. The password has no default: the seed refuses to run
  // without it.
  SEED_ADMIN_EMAIL: Joi.string().trim().lowercase().email().max(255).default('admin@example.com'),
  SEED_ADMIN_PASSWORD: Joi.string().min(8).max(72),
  // Optional dev `user` account, created by the seed only when its password is set.
  SEED_USER_EMAIL: Joi.string().trim().lowercase().email().max(255).default('user@example.com'),
  SEED_USER_PASSWORD: Joi.string().min(8).max(72),
  CLIENT_URL: clientUrl,
  // Email delivery. `log` only writes emails to the logger (dev/tests); a real provider needs its
  // API key, which has no default (§8.1).
  MAIL_PROVIDER: Joi.string()
    .valid(...MAIL_PROVIDER_VALUES)
    .default(MAIL_PROVIDERS.LOG),
  // `Name <address>` or a bare address. With a real provider the domain must be verified there.
  MAIL_FROM: Joi.string().trim().max(320).default('LMS <no-reply@example.com>'),
  // Empty counts as unset, so the blank line in `.env.example` (and compose) is fine with `log`.
  RESEND_API_KEY: Joi.string()
    .trim()
    .empty('')
    .when('MAIL_PROVIDER', {
      is: MAIL_PROVIDERS.RESEND,
      then: Joi.required(),
      otherwise: Joi.optional(),
    })
    .messages({ 'any.required': '"RESEND_API_KEY" is required when MAIL_PROVIDER=resend' }),
  PAYMENT_PROVIDER: Joi.string().default(PAYMENT_PROVIDERS.LOG),
}).unknown(true); // process.env holds many unrelated variables (PATH, HOME, ...)

const { value: env, error } = envSchema.validate(process.env, {
  abortEarly: false,
  convert: true,
});

if (error) {
  const lines = error.details.map((detail) => `  - ${detail.message}`).join('\n');
  process.stderr.write(`Invalid environment configuration:\n${lines}\n`);
  // Fail fast (§8.1): config loads before the logger/server exist, so there is nothing to
  // unwind and a thrown error would only add a noisy stack trace.
  // eslint-disable-next-line n/no-process-exit
  process.exit(1);
}

/**
 * @typedef {object} Config
 * @property {'development' | 'production' | 'test'} env
 * @property {boolean} isProduction
 * @property {boolean} isTest
 * @property {{ port: number, apiPrefix: string, clientUrl: string, trustProxyHops: number }} app
 *   `clientUrl`: web client base URL for links in emails. `trustProxyHops`: Express `trust proxy`.
 * @property {{ level: string }} log
 * @property {{ origins: readonly string[] }} cors Empty means CORS is off.
 * @property {{ enabled: boolean }} docs Swagger UI / OpenAPI spec at `/docs`.
 * @property {{ url: string, poolMax: number, ssl: boolean }} db
 * @property {{ windowMs: number, max: number }} rateLimit Global API limiter (§11).
 * @property {{ accessSecret: string, accessExpiresIn: number, refreshSecret: string,
 *   refreshExpiresIn: number, bcryptSaltRounds: number }} auth Lifetimes in seconds.
 * @property {{ provider: string, from: string, resendApiKey: string | undefined }} mail
 * @property {{ adminEmail: string, adminPassword: string | undefined, userEmail: string,
 *   userPassword: string | undefined }} seed Dev seed only.
 */

/** @type {Readonly<Config>} */
const config = Object.freeze({
  env: env.NODE_ENV,
  isProduction: env.NODE_ENV === 'production',
  isTest: env.NODE_ENV === 'test',
  app: Object.freeze({
    port: env.PORT,
    apiPrefix: env.API_PREFIX,
    clientUrl: env.CLIENT_URL,
    trustProxyHops: env.TRUST_PROXY_HOPS,
  }),
  log: Object.freeze({
    level: env.LOG_LEVEL,
  }),
  cors: Object.freeze({
    origins: Object.freeze(env.CORS_ORIGINS),
  }),
  docs: Object.freeze({
    enabled: env.API_DOCS_ENABLED,
  }),
  db: Object.freeze({
    url: env.DATABASE_URL,
    poolMax: env.DB_POOL_MAX,
    ssl: env.DB_SSL,
  }),
  rateLimit: Object.freeze({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.RATE_LIMIT_MAX,
  }),
  auth: Object.freeze({
    accessSecret: env.JWT_ACCESS_SECRET,
    accessExpiresIn: env.JWT_ACCESS_EXPIRES_IN,
    refreshSecret: env.JWT_REFRESH_SECRET,
    refreshExpiresIn: env.JWT_REFRESH_EXPIRES_IN,
    bcryptSaltRounds: env.BCRYPT_SALT_ROUNDS,
  }),
  mail: Object.freeze({
    provider: env.MAIL_PROVIDER,
    from: env.MAIL_FROM,
    resendApiKey: env.RESEND_API_KEY,
  }),
  seed: Object.freeze({
    adminEmail: env.SEED_ADMIN_EMAIL,
    adminPassword: env.SEED_ADMIN_PASSWORD,
    userEmail: env.SEED_USER_EMAIL,
    userPassword: env.SEED_USER_PASSWORD,
  }),
  PAYMENT_PROVIDER: env.PAYMENT_PROVIDER,
});

export default config;
