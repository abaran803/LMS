/**
 * Express application builder.
 *
 * `new App().app` is a fully configured express app with NO side effects: it never listens and
 * never connects to anything, so tests can drive it directly with Supertest (§12). Listening and
 * dependency connections belong to `Server` (src/server.js).
 */
import express from 'express';

export default class App {
  /** @type {import('express').Express} */
  app;

  constructor() {
    this.app = express();

    // The order matters: security headers first, error handling last (§8.6).
    this.#registerSecurity();
    this.#registerParsers();
    this.#registerLogging();
    this.#registerRoutes();
    this.#registerErrorHandling();
  }

  #registerSecurity() {
    this.app.disable('x-powered-by');
    // Behind exactly one load balancer / reverse proxy, so `req.ip` is the real client IP (§11).
    this.app.set('trust proxy', 1);
    // helmet, cors: §13 item 7.
  }

  #registerParsers() {
    // JSON / urlencoded parsers with body limits, compression: §13 item 7.
  }

  #registerLogging() {
    // requestId + pino-http: §13 item 7.
  }

  #registerRoutes() {
    // Module registry (rootModules at `/`, apiModules under `config.app.apiPrefix`): §13 item 11.
  }

  #registerErrorHandling() {
    // notFound + errorHandler, always registered last: §13 item 7.
  }
}
