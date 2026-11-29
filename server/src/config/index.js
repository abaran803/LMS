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

// Variables already set in the environment win over `.env` (dotenv never overrides).
dotenv.config({ quiet: true });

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
 * @property {{ port: number, apiPrefix: string }} app
 * @property {{ level: string }} log
 */

/** @type {Readonly<Config>} */
const config = Object.freeze({
  env: env.NODE_ENV,
  isProduction: env.NODE_ENV === 'production',
  isTest: env.NODE_ENV === 'test',
  app: Object.freeze({
    port: env.PORT,
    apiPrefix: env.API_PREFIX,
  }),
  log: Object.freeze({
    level: env.LOG_LEVEL,
  }),
});

export default config;
