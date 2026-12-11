import { z } from 'zod';

import { AUTH_LIMITS } from '@constants/auth.js';
import { emailField, nameField, passwordField } from '@schemas/userSchemas.js';

// Form schemas for the auth screens, mirroring the server's
// server/src/modules/auth/auth.validation.js.

const registerFields = z.object({
  name: nameField,
  email: emailField,
  password: passwordField,
  confirmPassword: z.string().min(1, { error: 'Confirm your password', abort: true }),
});

const passwordPair = registerFields.pick({ password: true, confirmPassword: true });

/**
 * The register form. `confirmPassword` is checked here only; it is not sent to the server, which
 * takes `name`, `email` and `password`.
 */
export const registerSchema = registerFields.refine(
  ({ password, confirmPassword }) => password === confirmPassword,
  {
    path: ['confirmPassword'],
    message: 'The passwords do not match',
    // By default zod skips an object's refine while any field is invalid; compare as soon as the
    // two password fields are valid, whatever the name and email hold.
    when: ({ value }) => passwordPair.safeParse(value).success,
  },
);

// An existing password: like the server, only required and bounded, not checked against the
// registration rules, so a password set under older rules still works.
const existingPasswordField = (requiredMessage) =>
  z
    .string()
    .min(1, { error: requiredMessage, abort: true })
    .max(AUTH_LIMITS.LOGIN_PASSWORD_MAX, 'This password is too long');

/** The login form. */
export const loginSchema = z.object({
  email: emailField,
  password: existingPasswordField('Enter your password'),
});

const changePasswordFields = z.object({
  currentPassword: existingPasswordField('Enter your current password'),
  newPassword: passwordField,
  confirmPassword: z.string().min(1, { error: 'Confirm your new password', abort: true }),
});

const currentAndNew = changePasswordFields.pick({ currentPassword: true, newPassword: true });
const newPair = changePasswordFields.pick({ newPassword: true, confirmPassword: true });

/**
 * The change-password form. The new password must differ from the current one (as on the
 * server) and match `confirmPassword`, which is checked here only; the server takes
 * `currentPassword` and `newPassword`.
 */
export const changePasswordSchema = changePasswordFields
  .refine(({ currentPassword, newPassword }) => currentPassword !== newPassword, {
    path: ['newPassword'],
    message: 'Choose a password different from your current one',
    when: ({ value }) => currentAndNew.safeParse(value).success,
  })
  .refine(({ newPassword, confirmPassword }) => newPassword === confirmPassword, {
    path: ['confirmPassword'],
    message: 'The passwords do not match',
    when: ({ value }) => newPair.safeParse(value).success,
  });

/** The forgot-password form. */
export const forgotPasswordSchema = z.object({
  email: emailField,
});

const resetPasswordFields = registerFields.pick({ password: true, confirmPassword: true });

/**
 * The reset-password form: a new password following the registration rules, and
 * `confirmPassword`, checked here only. The server takes `password` and the link's `token`.
 */
export const resetPasswordSchema = resetPasswordFields.refine(
  ({ password, confirmPassword }) => password === confirmPassword,
  {
    path: ['confirmPassword'],
    message: 'The passwords do not match',
    when: ({ value }) => resetPasswordFields.safeParse(value).success,
  },
);
