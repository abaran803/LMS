import { z } from 'zod';

import { ACCOUNT_TYPES } from '@constants/accountType.js';
import { PAGE_SIZE_OPTIONS, PAGINATION, SORT_ORDER } from '@constants/pagination.js';
import {
  COUNTRY_CODE_PATTERN,
  PASSWORD_PATTERN,
  PHONE_NUMBER_PATTERN,
  POSTAL_CODE_PATTERN,
  USER_DEFAULT_SORT_BY,
  USER_LIMITS,
  USER_SORT_FIELDS,
} from '@constants/user.js';

// Field schemas mirroring the server's joi rules (server/src/modules/user/user.validation.js), so
// a form catches what the server would reject before sending it. The server still validates;
// what it rejects anyway is mapped back onto the fields with `applyServerErrors`.
// Request schemas (one per form) are built from these in the feature modules.

const encoder = new TextEncoder();

// `abort: true` stops at an empty field, so it shows one error, not "required" and "invalid".
const required = (message) => ({ error: message, abort: true });

export const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, required('Enter an email address'))
  .max(USER_LIMITS.EMAIL_MAX, `Use at most ${USER_LIMITS.EMAIL_MAX} characters`)
  .pipe(z.email('Enter a valid email address'));

export const passwordField = z
  .string()
  .min(1, required('Enter a password'))
  .min(USER_LIMITS.PASSWORD_MIN, `Use at least ${USER_LIMITS.PASSWORD_MIN} characters`)
  .regex(PASSWORD_PATTERN, 'Include a lowercase letter, an uppercase letter and a digit')
  .refine(
    (value) => encoder.encode(value).length <= USER_LIMITS.PASSWORD_MAX_BYTES,
    'This password is too long',
  );

export const nameField = z
  .string()
  .trim()
  .min(1, required('Enter a name'))
  .max(USER_LIMITS.NAME_MAX, `Use at most ${USER_LIMITS.NAME_MAX} characters`);

// An optional text input: the server takes a non-empty string or `null` (which clears the value),
// so an empty input is sent as `null`.
const emptyToNull = (value) => (value === '' ? null : value);

const optionalText = (max) =>
  z.string().trim().max(max, `Use at most ${max} characters`).transform(emptyToNull);

const optionalPattern = (pattern, message) =>
  z
    .string()
    .trim()
    .refine((value) => value === '' || pattern.test(value), message)
    .transform(emptyToNull);

/** The optional profile fields. Wrap an object holding them in `withPhonePair`. */
export const profileFields = {
  country: optionalText(USER_LIMITS.REGION_MAX),
  state: optionalText(USER_LIMITS.REGION_MAX),
  city: optionalText(USER_LIMITS.REGION_MAX),
  address: optionalText(USER_LIMITS.ADDRESS_MAX),
  postalCode: z
    .string()
    .trim()
    .toUpperCase()
    .max(USER_LIMITS.POSTAL_CODE_MAX, `Use at most ${USER_LIMITS.POSTAL_CODE_MAX} characters`)
    .refine(
      (value) => value === '' || POSTAL_CODE_PATTERN.test(value),
      'Use only letters, digits, spaces and -',
    )
    .transform(emptyToNull),
  countryCode: optionalPattern(COUNTRY_CODE_PATTERN, 'Use a dialing code like +91'),
  phoneNumber: optionalPattern(PHONE_NUMBER_PATTERN, 'Use 4-14 digits, without the country code'),
};

/**
 * The country code and phone number are set together or both left empty (the server and the
 * database enforce this). The error goes on the empty one.
 */
export const withPhonePair = (schema) =>
  schema.superRefine(({ countryCode, phoneNumber }, ctx) => {
    if (countryCode === null && phoneNumber !== null) {
      ctx.addIssue({ code: 'custom', path: ['countryCode'], message: 'Add the country code' });
    }
    if (phoneNumber === null && countryCode !== null) {
      ctx.addIssue({ code: 'custom', path: ['phoneNumber'], message: 'Add the phone number' });
    }
  });

/**
 * The profile form (`PATCH /users/me`): name and the optional profile fields. Email, password and
 * account type are changed elsewhere.
 */
export const profileSchema = withPhonePair(
  z.object({
    name: nameField,
    ...profileFields,
  }),
);

/**
 * The admin "Add user" form (`POST /users`): the account details. The profile fields are left
 * for the user to fill in on their own profile.
 */
export const createUserSchema = z.object({
  name: nameField,
  email: emailField,
  password: passwordField,
  accountType: z.enum(Object.values(ACCOUNT_TYPES)),
  isActive: z.boolean(),
});

/**
 * The admin "Edit user" form (`PATCH /users/:id`): every field the server lets an admin change.
 * The password isn't here; it changes only through the auth flows.
 */
export const updateUserSchema = withPhonePair(
  z.object({
    name: nameField,
    email: emailField,
    accountType: z.enum(Object.values(ACCOUNT_TYPES)),
    isActive: z.boolean(),
    ...profileFields,
  }),
);

/** A user id in a URL (`/admin/users/:userId`): the server's ids are UUIDs. */
export const userIdSchema = z.uuid();

/**
 * The admin user list's URL query (`/admin/users?search=…&page=2`), mirroring the server's
 * `listUsersQuery`. It reads what anyone may type in the address bar, so it never fails: a
 * missing or invalid value falls back to its default (`.catch`). `isActive` arrives as the
 * string `true` / `false`.
 */
export const userListParamsSchema = z.object({
  page: z.coerce.number().int().min(1).catch(PAGINATION.DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .refine((value) => PAGE_SIZE_OPTIONS.includes(value))
    .catch(PAGINATION.DEFAULT_LIMIT),
  sortBy: z.enum(Object.values(USER_SORT_FIELDS)).catch(USER_DEFAULT_SORT_BY),
  sortOrder: z.enum(Object.values(SORT_ORDER)).catch(SORT_ORDER.DESC),
  search: z.string().trim().max(USER_LIMITS.SEARCH_MAX).catch(''),
  accountType: z.enum(Object.values(ACCOUNT_TYPES)).optional().catch(undefined),
  isActive: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional()
    .catch(undefined),
});
