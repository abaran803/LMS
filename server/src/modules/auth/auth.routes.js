import { Router } from 'express';

import { authenticate, authRateLimiter, validate } from '#common/middlewares/index.js';

import {
  AUTH_FORGOT_PASSWORD_PATH,
  AUTH_LOGIN_PATH,
  AUTH_LOGOUT_PATH,
  AUTH_PASSWORD_PATH,
  AUTH_REFRESH_PATH,
  AUTH_REGISTER_PATH,
  AUTH_RESEND_VERIFICATION_PATH,
  AUTH_RESET_PASSWORD_PATH,
  AUTH_VERIFY_EMAIL_PATH,
} from './auth.constants.js';
import {
  changePasswordBody,
  emailBody,
  loginBody,
  refreshBody,
  registerBody,
  resetPasswordBody,
  verifyEmailBody,
} from './auth.validation.js';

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

  // Email links. Public, because the user may be signed out (or, past the verification grace
  // period, unable to sign in). Rate limited: they send email or check guessable input.
  router.post(
    AUTH_VERIFY_EMAIL_PATH,
    authRateLimiter,
    validate({ body: verifyEmailBody }),
    controller.verifyEmail,
  );
  router.post(
    AUTH_RESEND_VERIFICATION_PATH,
    authRateLimiter,
    validate({ body: emailBody }),
    controller.resendVerification,
  );
  router.post(
    AUTH_FORGOT_PASSWORD_PATH,
    authRateLimiter,
    validate({ body: emailBody }),
    controller.forgotPassword,
  );
  router.post(
    AUTH_RESET_PASSWORD_PATH,
    authRateLimiter,
    validate({ body: resetPasswordBody }),
    controller.resetPassword,
  );

  // Signed-in, verified user. The limiter slows down guessing `currentPassword` with a stolen
  // access token.
  router.patch(
    AUTH_PASSWORD_PATH,
    authenticate,
    authRateLimiter,
    validate({ body: changePasswordBody }),
    controller.changePassword,
  );

  return router;
}
