/**
 * Database access (PostgreSQL via Prisma Client).
 *
 * `class Database` owns the single PrismaClient of the process. Prisma 7 talks to Postgres
 * through a driver adapter (`@prisma/adapter-pg`, a `pg` pool), so the pool settings from config
 * are passed here. Repositories use `database.client` (or the `tx` of a transaction); nothing
 * else creates a PrismaClient.
 */
import { PrismaPg } from '@prisma/adapter-pg';

import logger from '#common/utils/logger.js';
import config from '#config/index.js';
import { PrismaClient } from '#src/generated/prisma/index.js';

/** How long to wait for a free connection (and for a new one to open) before failing. */
const CONNECTION_TIMEOUT_MS = 5_000;
/** Idle pooled connections are closed after this. */
const IDLE_TIMEOUT_MS = 30_000;

/**
 * @typedef {object} DatabaseOptions
 * @property {string} [url] Postgres connection URL.
 * @property {number} [poolMax] Max connections in the pool.
 * @property {boolean} [ssl] TLS with certificate verification.
 */

export class Database {
  /** @type {PrismaClient} */
  #client;

  /** @param {DatabaseOptions} [options] Defaults come from `config.db`. */
  constructor({ url = config.db.url, poolMax = config.db.poolMax, ssl = config.db.ssl } = {}) {
    const adapter = new PrismaPg({
      connectionString: url,
      max: poolMax,
      ssl: ssl ? { rejectUnauthorized: true } : false,
      connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
      idleTimeoutMillis: IDLE_TIMEOUT_MS,
    });

    this.#client = new PrismaClient({
      adapter,
      // Warnings go through the shared pino logger instead of stdout. `error` is left out on
      // purpose: failed queries are also thrown, and the caller / errorHandler logs them once.
      log: [{ emit: 'event', level: 'warn' }],
    });

    this.#client.$on('warn', (event) => logger.warn({ prisma: event }, 'Prisma warning'));
  }

  /** The PrismaClient. Repositories reach models through it (`client.course`, …). */
  get client() {
    return this.#client;
  }

  /**
   * Opens the pool and checks the database answers, so the server fails at startup instead of
   * on the first request when the DB is unreachable or the credentials are wrong.
   * @returns {Promise<void>}
   */
  async connect() {
    await this.#client.$connect();
    await this.#client.$queryRaw`SELECT 1`;
    logger.info('Database connected');
  }

  /**
   * Readiness check: `true` when a trivial query succeeds. Never throws.
   * @returns {Promise<boolean>}
   */
  async isHealthy() {
    try {
      await this.#client.$queryRaw`SELECT 1`;
      return true;
    } catch (err) {
      logger.warn({ err }, 'Database health check failed');
      return false;
    }
  }

  /**
   * Runs `fn` in an interactive transaction. Pass the given `tx` to every repository call inside
   * it. Everything is rolled back if `fn` throws.
   *
   * @template T
   * @param {(tx: import('#src/generated/prisma/index.js').Prisma.TransactionClient) => Promise<T>} fn
   * @param {{ maxWait?: number, timeout?: number, isolationLevel?: string }} [options]
   * @returns {Promise<T>}
   */
  transaction(fn, options) {
    return this.#client.$transaction(fn, options);
  }

  /**
   * Closes the pool. Safe to call when never connected.
   * @returns {Promise<void>}
   */
  async disconnect() {
    await this.#client.$disconnect();
    logger.info('Database disconnected');
  }
}

/** The process-wide instance. */
const database = new Database();

export default database;
