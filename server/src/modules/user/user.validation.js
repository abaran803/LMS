import Joi from 'joi';

import { ACCOUNT_TYPE_VALUES, PAGINATION, SORT_ORDER } from '#common/constants/index.js';

import {
  COUNTRY_CODE_PATTERN,
  PASSWORD_PATTERN,
  PHONE_NUMBER_PATTERN,
  POSTAL_CODE_PATTERN,
  USER_DEFAULT_SORT_BY,
  USER_LIMITS,
  USER_SORTABLE_FIELDS,
} from './user.constants.js';

// ---------------------------------------------------------------------------------------------
// Field schemas
// ---------------------------------------------------------------------------------------------

export const emailField = Joi.string().trim().lowercase().email().max(USER_LIMITS.EMAIL_MAX);

export const passwordField = Joi.string()
  .min(USER_LIMITS.PASSWORD_MIN)
  .pattern(PASSWORD_PATTERN)
  .custom((value, helpers) =>
    Buffer.byteLength(value, 'utf8') > USER_LIMITS.PASSWORD_MAX_BYTES
      ? helpers.error('password.maxBytes')
      : value,
  )
  .messages({
    'string.pattern.base':
      '{#label} must contain at least one lowercase letter, one uppercase letter and one digit',
    'password.maxBytes': `{#label} must be at most ${USER_LIMITS.PASSWORD_MAX_BYTES} bytes`,
  });

export const nameField = Joi.string().trim().min(1).max(USER_LIMITS.NAME_MAX);

/** Optional free-text profile field. `null` clears it; an empty string is rejected. */
const optionalText = (max) => Joi.string().trim().min(1).max(max).allow(null);

const profileFields = {
  country: optionalText(USER_LIMITS.REGION_MAX),
  state: optionalText(USER_LIMITS.REGION_MAX),
  city: optionalText(USER_LIMITS.REGION_MAX),
  address: optionalText(USER_LIMITS.ADDRESS_MAX),
  postalCode: optionalText(USER_LIMITS.POSTAL_CODE_MAX)
    .uppercase()
    .pattern(POSTAL_CODE_PATTERN)
    .messages({
      'string.pattern.base': '{#label} must contain only letters, digits, spaces and -',
    }),
  countryCode: Joi.string()
    .trim()
    .pattern(COUNTRY_CODE_PATTERN)
    .allow(null)
    .messages({ 'string.pattern.base': '{#label} must be a dialing code like +91' }),
  phoneNumber: Joi.string()
    .trim()
    .pattern(PHONE_NUMBER_PATTERN)
    .allow(null)
    .messages({ 'string.pattern.base': '{#label} must be 4-14 digits, without the country code' }),
};

const accountTypeField = Joi.string().valid(...ACCOUNT_TYPE_VALUES);

/**
 * `countryCode` and `phoneNumber` are sent together (also a DB CHECK constraint): both set,
 * both `null`, or neither sent.
 * @param {import('joi').ObjectSchema} schema
 */
const withPhonePair = (schema) =>
  schema
    .and('countryCode', 'phoneNumber')
    .custom((value, helpers) => {
      // `.and()` already guarantees both keys are present or both absent.
      const isCodeNull = value.countryCode === null;
      const isNumberNull = value.phoneNumber === null;
      return isCodeNull === isNumberNull ? value : helpers.error('phone.pair');
    })
    .messages({
      'phone.pair': 'countryCode and phoneNumber must both be set or both be null',
    });

// ---------------------------------------------------------------------------------------------
// Request schemas
// ---------------------------------------------------------------------------------------------

export const userIdParams = Joi.object({
  id: Joi.string().uuid().required(),
});

export const listUsersQuery = Joi.object({
  page: Joi.number().integer().min(1).default(PAGINATION.DEFAULT_PAGE),
  limit: Joi.number().integer().min(1).max(PAGINATION.MAX_LIMIT).default(PAGINATION.DEFAULT_LIMIT),
  sortBy: Joi.string()
    .valid(...Object.keys(USER_SORTABLE_FIELDS))
    .default(USER_DEFAULT_SORT_BY),
  sortOrder: Joi.string()
    .valid(...Object.values(SORT_ORDER))
    .default(SORT_ORDER.DESC),
  search: Joi.string().trim().max(USER_LIMITS.SEARCH_MAX).empty(''),
  accountType: accountTypeField,
  isActive: Joi.boolean(),
});

/** Admin creates an account of any type. */
export const createUserBody = withPhonePair(
  Joi.object({
    email: emailField.required(),
    password: passwordField.required(),
    name: nameField.required(),
    accountType: accountTypeField,
    isActive: Joi.boolean(),
    ...profileFields,
  }),
);

/** `PATCH /users/me`: profile fields only. Email, password and account type are not here. */
export const updateProfileBody = withPhonePair(
  Joi.object({
    name: nameField,
    ...profileFields,
  }).min(1),
);

/** `PATCH /users/:id` (admin). Password changes belong to the auth module's flows. */
export const updateUserBody = withPhonePair(
  Joi.object({
    email: emailField,
    name: nameField,
    accountType: accountTypeField,
    isActive: Joi.boolean(),
    ...profileFields,
  }).min(1),
);
