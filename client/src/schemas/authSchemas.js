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

/**
 * The login form. Like the server, the password is only required and bounded, not checked
 * against the registration rules.
 */
export const loginSchema = z.object({
  email: emailField,
  password: z
    .string()
    .min(1, { error: 'Enter your password', abort: true })
    .max(AUTH_LIMITS.LOGIN_PASSWORD_MAX, 'This password is too long'),
});
