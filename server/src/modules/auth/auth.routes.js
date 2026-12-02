import { Router } from 'express';

import { authRateLimiter, validate } from '#common/middlewares/index.js';

import { AUTH_LOGIN_PATH, AUTH_REFRESH_PATH, AUTH_REGISTER_PATH } from './auth.constants.js';
import { loginBody, refreshBody, registerBody } from './auth.validation.js';

/** @param {import('./auth.controller.js').default} controller */
export default function createAuthRouter(controller) {
  const router = Router();

  // Public routes. The stricter limiter goes before `validate()` (§11), so invalid bodies count.
  router.post(
    AUTH_REGISTER_PATH,
    authRateLimiter,
    validate({ body: registerBody }),
    controller.register,
  );
  router.post(AUTH_LOGIN_PATH, authRateLimiter, validate({ body: loginBody }), controller.login);
  router.post(AUTH_REFRESH_PATH, validate({ body: refreshBody }), controller.refresh);

  return router;
}
