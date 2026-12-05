import Joi from 'joi';

import { emailField, nameField, passwordField } from '#modules/user/user.validation.js';

import { ACCOUNT_TOKEN_PATTERN, AUTH_LIMITS, AUTH_MODULE_MESSAGES } from './auth.constants.js';

/** The one-time token from an email link (opaque, base64url). */
const accountTokenField = Joi.string()
  .trim()
  .max(AUTH_LIMITS.ACCOUNT_TOKEN_MAX)
  .pattern(ACCOUNT_TOKEN_PATTERN)
  .messages({ 'string.pattern.base': AUTH_MODULE_MESSAGES.INVALID_TOKEN_FORMAT });

/**
 * `POST /auth/register`. No `accountType` or `isActive`: unknown keys are stripped, and the
 * service forces a `user` account anyway. Profile fields are set later with `PATCH /users/me`.
 */
export const registerBody = Joi.object({
  email: emailField.required(),
  password: passwordField.required(),
  name: nameField.required(),
});

/** `POST /auth/login`. The password is only bounded, not checked against the current rules. */
export const loginBody = Joi.object({
  email: emailField.required(),
  password: Joi.string().max(AUTH_LIMITS.LOGIN_PASSWORD_MAX).required(),
});

/** `POST /auth/refresh` and `POST /auth/logout`. */
export const refreshBody = Joi.object({
  refreshToken: Joi.string().trim().max(AUTH_LIMITS.REFRESH_TOKEN_MAX).required(),
});

/**
 * `PATCH /auth/password`. `currentPassword` is only bounded, like the login password; the new one
 * must meet the current rules and differ from the old one.
 */
export const changePasswordBody = Joi.object({
  currentPassword: Joi.string().max(AUTH_LIMITS.LOGIN_PASSWORD_MAX).required(),
  newPassword: passwordField
    .invalid(Joi.ref('currentPassword'))
    .required()
    .messages({ 'any.invalid': AUTH_MODULE_MESSAGES.PASSWORD_UNCHANGED }),
});

/** `POST /auth/verify-email`. */
export const verifyEmailBody = Joi.object({
  token: accountTokenField.required(),
});

/** `POST /auth/verify-email/resend` and `POST /auth/forgot-password`. */
export const emailBody = Joi.object({
  email: emailField.required(),
});

/** `POST /auth/reset-password`. The new password must meet the current rules. */
export const resetPasswordBody = Joi.object({
  token: accountTokenField.required(),
  password: passwordField.required(),
});
