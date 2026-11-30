/**
 * Process entry point.
 *
 * `class Server` owns everything with side effects: connecting dependencies, listening, and
 * shutting down gracefully on signals or fatal errors (§8.6). The express app itself is built
 * by `App` (src/app.js), which has no side effects.
 */
import http from 'node:http';
import process from 'node:process';

import {
  HEADERS_TIMEOUT_MS,
  KEEP_ALIVE_TIMEOUT_MS,
  SHUTDOWN_TIMEOUT_MS,
} from '#common/constants/index.js';
import logger from '#common/utils/logger.js';
import config from '#config/index.js';
import database from '#database/index.js';
import App from '#src/app.js';

const SHUTDOWN_SIGNALS = Object.freeze(['SIGINT', 'SIGTERM']);

export default class Server {
  /** @type {import('express').Express} */
  #app;
  /** @type {number} */
  #port;
  /** @type {import('#database/index.js').Database} */
  #database;
  /** @type {http.Server | null} */
  #httpServer = null;
  #isShuttingDown = false;

  /**
   * @param {{
   *   app?: import('express').Express,
   *   port?: number,
   *   database?: import('#database/index.js').Database,
   * }} [options]
   */
  constructor({ app = new App().app, port = config.app.port, database: db = database } = {}) {
    this.#app = app;
    this.#port = port;
    this.#database = db;
  }

  /**
   * Connects dependencies, then starts listening. Resolves once the port is bound.
   * @returns {Promise<void>}
   */
  async start() {
    this.#registerProcessHandlers();

    // Before listening, so no request is accepted while the DB is unreachable.
    await this.#database.connect();

    this.#httpServer = http.createServer(this.#app);
    this.#httpServer.keepAliveTimeout = KEEP_ALIVE_TIMEOUT_MS;
    this.#httpServer.headersTimeout = HEADERS_TIMEOUT_MS;

    await new Promise((resolve, reject) => {
      this.#httpServer.once('error', reject);
      this.#httpServer.listen(this.#port, () => {
        this.#httpServer.off('error', reject);
        resolve();
      });
    });

    logger.info({ port: this.#port, apiPrefix: config.app.apiPrefix }, 'Server listening');
  }

  /**
   * Stops accepting connections, waits for in-flight requests, then releases dependencies.
   * Idempotent: a second signal while shutting down is ignored. If cleanup takes longer than
   * `SHUTDOWN_TIMEOUT_MS`, the process is force-exited with code 1.
   *
   * @param {string} reason signal name or a short description of why the process is stopping
   * @param {number} [exitCode=0]
   * @returns {Promise<void>}
   */
  async shutdown(reason, exitCode = 0) {
    if (this.#isShuttingDown) return;
    this.#isShuttingDown = true;

    logger.info({ reason }, 'Shutting down');

    // unref() so this timer alone never keeps the process alive once cleanup is done.
    setTimeout(() => {
      logger.fatal({ timeoutMs: SHUTDOWN_TIMEOUT_MS }, 'Graceful shutdown timed out, forcing exit');
      // A hung connection or dependency must not keep the process alive forever.
      // eslint-disable-next-line n/no-process-exit
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS).unref();

    try {
      // HTTP first: in-flight requests may still need the DB.
      await this.#closeHttpServer();
      await this.#database.disconnect();
      logger.info('Shutdown complete');
    } catch (err) {
      logger.error({ err }, 'Error during shutdown');
      exitCode = 1;
    }

    // Let the event loop drain instead of calling process.exit(), so pending log writes flush.
    process.exitCode = exitCode;
  }

  /** @returns {Promise<void>} */
  async #closeHttpServer() {
    if (!this.#httpServer?.listening) return;

    await new Promise((resolve, reject) => {
      // close() stops new connections and resolves once in-flight requests finish; idle
      // keep-alive sockets are closed by Node itself.
      this.#httpServer.close((err) => (err ? reject(err) : resolve()));
    });
  }

  #registerProcessHandlers() {
    for (const signal of SHUTDOWN_SIGNALS) {
      process.once(signal, () => this.shutdown(signal));
    }

    // The process state is unknown after these, so stop gracefully with a failure code (§8.2).
    process.on('unhandledRejection', (reason) => {
      logger.fatal({ err: reason }, 'Unhandled promise rejection');
      this.shutdown('unhandledRejection', 1);
    });
    process.on('uncaughtException', (err) => {
      logger.fatal({ err }, 'Uncaught exception');
      this.shutdown('uncaughtException', 1);
    });
  }
}

const server = new Server();

try {
  await server.start();
} catch (err) {
  logger.fatal({ err }, 'Failed to start server');
  await server.shutdown('startupFailure', 1);
}
