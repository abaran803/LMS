/**
 * Express application builder.
 *
 * `new App().app` is a fully configured express app with NO side effects: it never listens and
 * never connects to anything, so tests can drive it directly with Supertest (§12). Listening and
 * dependency connections belong to `Server` (src/server.js).
 */
import compression from 'compression';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';

import { BODY_LIMIT, REQUEST_ID_HEADER } from '#common/constants/index.js';
import {
  apiRateLimiter,
  errorHandler,
  notFound,
  requestId,
  requestLogger,
} from '#common/middlewares/index.js';
import config from '#config/index.js';
import { apiModules, rootModules } from '#modules/index.js';

export default class App {
  /** @type {import('express').Express} */
  app;

  constructor() {
    this.app = express();

    // The order matters: logging first so every request (even one rejected by a parser) has an
    // id and a log line; error handling last (§8.6).
    this.#registerLogging();
    this.#registerSecurity();
    this.#registerParsers();
    this.#registerRoutes();
    this.#registerErrorHandling();
  }

  #registerLogging() {
    this.app.use(requestId);
    this.app.use(requestLogger);
  }

  #registerSecurity() {
    this.app.disable('x-powered-by');
    // Trust exactly as many proxy hops as sit in front of the API (`TRUST_PROXY_HOPS`), so
    // `req.ip` is the real client IP (§11).
    this.app.set('trust proxy', config.app.trustProxyHops);
    this.app.use(helmet());

    // No allowlist means no CORS headers at all, so browsers block cross-origin calls (§11).
    if (config.cors.origins.length > 0) {
      this.app.use(
        cors({
          origin: [...config.cors.origins],
          // Lets browser clients read the request id to quote it in bug reports.
          exposedHeaders: [REQUEST_ID_HEADER],
        }),
      );
    }

    // Only the API is throttled, never `/health`, so probes can't be rate limited (§11). It runs
    // before the parsers, so a client over the limit costs no body parsing.
    this.app.use(config.app.apiPrefix, apiRateLimiter);
  }

  #registerParsers() {
    this.app.use(compression());
    this.app.use(express.json({ limit: BODY_LIMIT }));
    // `extended: false`: flat key/value pairs only, no nested objects built from the body.
    this.app.use(express.urlencoded({ extended: false, limit: BODY_LIMIT }));
  }

  #registerRoutes() {
    for (const { path, router } of rootModules) this.app.use(path, router);

    const apiRouter = express.Router();
    for (const { path, router } of apiModules) apiRouter.use(path, router);
    this.app.use(config.app.apiPrefix, apiRouter);
  }

  #registerErrorHandling() {
    this.app.use(notFound);
    this.app.use(errorHandler);
  }
}
