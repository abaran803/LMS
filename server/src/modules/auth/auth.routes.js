import { Router } from 'express';

import { authenticate, authRateLimiter, validate } from '#common/middlewares/index.js';

import {
  AUTH_LOGIN_PATH,
  AUTH_LOGOUT_PATH,
  AUTH_PASSWORD_PATH,
  AUTH_REFRESH_PATH,
  AUTH_REGISTER_PATH,
} from './auth.constants.js';
import { changePasswordBody, loginBody, refreshBody, registerBody } from './auth.validation.js';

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
  // The refresh token is the credential, so logout works after the access token has expired.
  router.post(AUTH_LOGOUT_PATH, validate({ body: refreshBody }), controller.logout);

  // Signed-in user. The limiter slows down guessing `currentPassword` with a stolen access token.
  router.patch(
    AUTH_PASSWORD_PATH,
    authenticate,
    authRateLimiter,
    validate({ body: changePasswordBody }),
    controller.changePassword,
  );

  return router;
}
