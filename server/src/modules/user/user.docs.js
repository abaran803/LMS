/**
 * OpenAPI docs of the `/users` routes (`user.routes.js`). Paths are relative to the module's
 * mount path; the `docs` module prefixes them. Keep this file in sync with the routes, the joi
 * schemas in `user.validation.js` and the errors thrown by `UserService`.
 */
import {
  ADMIN_TOKEN_ERRORS,
  API_ERRORS,
  BODY_ERRORS,
  TOKEN_ERRORS,
  VERIFIED_TOKEN_ERRORS,
} from '#common/docs/openapi.components.js';
import {
  DOCS_AUTH,
  errorCase,
  noContentResponse,
  operation,
  pathParam,
  queryParam,
  requestBody,
  schemaRef,
  successResponse,
  validationCase,
} from '#common/docs/openapi.helper.js';
import {
  ACCOUNT_TYPE_VALUES,
  ACCOUNT_TYPES,
  ERROR_CODES,
  HTTP_STATUS,
  PAGINATION,
  SORT_ORDER,
} from '#common/constants/index.js';

import {
  COUNTRY_CODE_PATTERN,
  PASSWORD_PATTERN,
  PHONE_NUMBER_PATTERN,
  POSTAL_CODE_PATTERN,
  USER_DEFAULT_SORT_BY,
  USER_LIMITS,
  USER_MESSAGES,
  USER_SORTABLE_FIELDS,
} from './user.constants.js';

// ---------------------------------------------------------------------------------------------
// Field schemas (request side), also used by the auth docs
// ---------------------------------------------------------------------------------------------

export const USER_FIELD_DOCS = Object.freeze({
  email: {
    type: 'string',
    format: 'email',
    maxLength: USER_LIMITS.EMAIL_MAX,
    description: 'Trimmed and lowercased.',
    example: 'jane.doe@example.com',
  },
  password: {
    type: 'string',
    format: 'password',
    minLength: USER_LIMITS.PASSWORD_MIN,
    maxLength: USER_LIMITS.PASSWORD_MAX_BYTES,
    pattern: PASSWORD_PATTERN.source,
    description: `At least ${USER_LIMITS.PASSWORD_MIN} characters with a lowercase letter, an uppercase letter and a digit; at most ${USER_LIMITS.PASSWORD_MAX_BYTES} **bytes** (UTF-8).`,
    example: 'Secret123',
  },
  name: {
    type: 'string',
    minLength: 1,
    maxLength: USER_LIMITS.NAME_MAX,
    description: 'Trimmed.',
    example: 'Jane Doe',
  },
  accountType: {
    type: 'string',
    enum: [...ACCOUNT_TYPE_VALUES],
    default: ACCOUNT_TYPES.USER,
    example: ACCOUNT_TYPES.USER,
  },
  isActive: {
    type: 'boolean',
    default: true,
    description: '`false` blocks sign-in (existing access tokens work until they expire).',
    example: true,
  },
});

/** Optional profile fields: `null` clears one (JSON only), an empty string is rejected. */
const nullableText = (maxLength, example, description) => ({
  type: 'string',
  nullable: true,
  minLength: 1,
  maxLength,
  example,
  description: `${description ? `${description} ` : ''}Trimmed; \`null\` clears it.`,
});

const PROFILE_FIELD_DOCS = Object.freeze({
  country: nullableText(USER_LIMITS.REGION_MAX, 'India'),
  state: nullableText(USER_LIMITS.REGION_MAX, 'Karnataka'),
  city: nullableText(USER_LIMITS.REGION_MAX, 'Bengaluru'),
  address: nullableText(USER_LIMITS.ADDRESS_MAX, '12 MG Road'),
  postalCode: {
    ...nullableText(
      USER_LIMITS.POSTAL_CODE_MAX,
      '560001',
      'Letters, digits, spaces and `-`; uppercased.',
    ),
    pattern: POSTAL_CODE_PATTERN.source,
  },
  countryCode: {
    type: 'string',
    nullable: true,
    pattern: COUNTRY_CODE_PATTERN.source,
    description:
      'Dialing code like `+91`. Send together with `phoneNumber`: both set, both `null`, or neither.',
    example: '+91',
  },
  phoneNumber: {
    type: 'string',
    nullable: true,
    pattern: PHONE_NUMBER_PATTERN.source,
    description: '4-14 digits, without the country code. Send together with `countryCode`.',
    example: '9876543210',
  },
});

// ---------------------------------------------------------------------------------------------
// Component schemas (response side)
// ---------------------------------------------------------------------------------------------

const nullableString = (example, format) => ({
  type: 'string',
  nullable: true,
  ...(format && { format }),
  example,
});

export const USER_DOC_SCHEMAS = Object.freeze({
  User: {
    type: 'object',
    description: 'Public account fields. Never contains the password hash.',
    required: ['id', 'email', 'name', 'accountType', 'isActive', 'createdAt', 'updatedAt'],
    properties: {
      id: { type: 'string', format: 'uuid', example: '9b2f6c1e-4a7d-4e2b-8f3a-1c5d7e9a0b24' },
      email: { type: 'string', format: 'email', example: 'jane.doe@example.com' },
      name: { type: 'string', example: 'Jane Doe' },
      accountType: { type: 'string', enum: [...ACCOUNT_TYPE_VALUES], example: 'user' },
      country: nullableString('India'),
      state: nullableString('Karnataka'),
      city: nullableString('Bengaluru'),
      address: nullableString('12 MG Road'),
      postalCode: nullableString('560001'),
      countryCode: nullableString('+91'),
      phoneNumber: nullableString('9876543210'),
      isActive: { type: 'boolean', example: true },
      emailVerifiedAt: {
        ...nullableString('2026-12-01T10:05:00.000Z', 'date-time'),
        description: '`null` = email not verified.',
      },
      lastLoginAt: nullableString('2026-12-06T08:30:00.000Z', 'date-time'),
      createdAt: { type: 'string', format: 'date-time', example: '2026-12-01T10:00:00.000Z' },
      updatedAt: { type: 'string', format: 'date-time', example: '2026-12-06T08:30:00.000Z' },
    },
  },
  EmailVerification: {
    type: 'object',
    description:
      'Verification status. While unverified the account may sign in until `deadline` (3 days ' +
      'after registering), with access tokens that only work on `GET /users/me`.',
    required: ['isVerified', 'verifiedAt', 'deadline', 'secondsRemaining', 'isGracePeriodOver'],
    properties: {
      isVerified: { type: 'boolean' },
      verifiedAt: { type: 'string', format: 'date-time', nullable: true },
      deadline: {
        type: 'string',
        format: 'date-time',
        nullable: true,
        description: 'End of the sign-in grace period; `null` once verified.',
      },
      secondsRemaining: {
        type: 'integer',
        nullable: true,
        minimum: 0,
        description: 'Until `deadline` (for a countdown); `null` once verified.',
      },
      isGracePeriodOver: {
        type: 'boolean',
        description: 'Unverified and past `deadline`: login and refresh are refused.',
      },
    },
  },
  UserWithEmailVerification: {
    allOf: [
      schemaRef('User'),
      {
        type: 'object',
        required: ['emailVerification'],
        properties: { emailVerification: schemaRef('EmailVerification') },
      },
    ],
  },
});

// ---------------------------------------------------------------------------------------------
// Examples
// ---------------------------------------------------------------------------------------------

export const USER_EXAMPLE = Object.freeze({
  id: '9b2f6c1e-4a7d-4e2b-8f3a-1c5d7e9a0b24',
  email: 'jane.doe@example.com',
  name: 'Jane Doe',
  accountType: ACCOUNT_TYPES.USER,
  country: 'India',
  state: 'Karnataka',
  city: 'Bengaluru',
  address: '12 MG Road',
  postalCode: '560001',
  countryCode: '+91',
  phoneNumber: '9876543210',
  isActive: true,
  emailVerifiedAt: '2026-12-01T10:05:00.000Z',
  lastLoginAt: '2026-12-06T08:30:00.000Z',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-06T08:30:00.000Z',
});

/** A just-registered account: no profile, unverified, never logged in. */
export const NEW_USER_EXAMPLE = Object.freeze({
  ...USER_EXAMPLE,
  country: null,
  state: null,
  city: null,
  address: null,
  postalCode: null,
  countryCode: null,
  phoneNumber: null,
  emailVerifiedAt: null,
  lastLoginAt: null,
  createdAt: '2026-12-06T08:00:00.000Z',
  updatedAt: '2026-12-06T08:00:00.000Z',
});

export const VERIFIED_STATUS_EXAMPLE = Object.freeze({
  isVerified: true,
  verifiedAt: '2026-12-01T10:05:00.000Z',
  deadline: null,
  secondsRemaining: null,
  isGracePeriodOver: false,
});

export const UNVERIFIED_STATUS_EXAMPLE = Object.freeze({
  isVerified: false,
  verifiedAt: null,
  deadline: '2026-12-09T08:00:00.000Z',
  secondsRemaining: 259200,
  isGracePeriodOver: false,
});

const ADMIN_EXAMPLE = Object.freeze({
  ...USER_EXAMPLE,
  id: '1d4e7a90-3c2b-4f6e-9a8d-5b7c0e2f4a61',
  email: 'admin@example.com',
  name: 'Admin',
  accountType: ACCOUNT_TYPES.ADMIN,
});

// ---------------------------------------------------------------------------------------------
// Shared errors and parameters
// ---------------------------------------------------------------------------------------------

const ERRORS = Object.freeze({
  NOT_FOUND: errorCase(
    HTTP_STATUS.NOT_FOUND,
    ERROR_CODES.NOT_FOUND,
    USER_MESSAGES.NOT_FOUND,
    'No such user, or it was deleted',
  ),
  OWN_ACCOUNT_GONE: errorCase(
    HTTP_STATUS.NOT_FOUND,
    ERROR_CODES.NOT_FOUND,
    USER_MESSAGES.NOT_FOUND,
    'Own account was deleted while the access token is still valid',
  ),
  EMAIL_TAKEN: errorCase(
    HTTP_STATUS.CONFLICT,
    ERROR_CODES.CONFLICT,
    USER_MESSAGES.EMAIL_TAKEN,
    'Another account already uses this email',
  ),
  INVALID_ID: validationCase('`id` is not a UUID', [
    { location: 'params', field: 'id', message: 'id must be a valid GUID' },
  ]),
  PHONE_PAIR: validationCase('Only one of `countryCode` / `phoneNumber` sent', [
    {
      location: 'body',
      field: '',
      message: 'value contains [countryCode] without its required peers [phoneNumber]',
    },
  ]),
  PHONE_PAIR_NULL: validationCase('One of `countryCode` / `phoneNumber` is `null`, the other set', [
    {
      location: 'body',
      field: '',
      message: 'countryCode and phoneNumber must both be set or both be null',
    },
  ]),
  EMPTY_PATCH: validationCase('Empty body', [
    { location: 'body', field: '', message: 'value must have at least 1 key' },
  ]),
});

const ID_PARAM = pathParam(
  'id',
  { type: 'string', format: 'uuid', example: USER_EXAMPLE.id },
  'User id.',
);

const USER_DATA = schemaRef('User');

// ---------------------------------------------------------------------------------------------
// Request bodies
// ---------------------------------------------------------------------------------------------

const PROFILE_BODY_SCHEMA = {
  type: 'object',
  minProperties: 1,
  properties: { name: USER_FIELD_DOCS.name, ...PROFILE_FIELD_DOCS },
};

const CREATE_BODY_SCHEMA = {
  type: 'object',
  required: ['email', 'password', 'name'],
  properties: {
    email: USER_FIELD_DOCS.email,
    password: USER_FIELD_DOCS.password,
    name: USER_FIELD_DOCS.name,
    accountType: USER_FIELD_DOCS.accountType,
    isActive: USER_FIELD_DOCS.isActive,
    ...PROFILE_FIELD_DOCS,
  },
};

const UPDATE_BODY_SCHEMA = {
  type: 'object',
  minProperties: 1,
  properties: {
    email: {
      ...USER_FIELD_DOCS.email,
      description: 'Trimmed and lowercased. A new email is unverified until its owner verifies it.',
    },
    name: USER_FIELD_DOCS.name,
    accountType: { ...USER_FIELD_DOCS.accountType, default: undefined },
    isActive: { ...USER_FIELD_DOCS.isActive, default: undefined },
    ...PROFILE_FIELD_DOCS,
  },
};

// ---------------------------------------------------------------------------------------------
// Paths
// ---------------------------------------------------------------------------------------------

export default Object.freeze({
  tag: {
    name: 'Users',
    description: 'Own profile (`/me`) and admin account management.',
  },
  schemas: USER_DOC_SCHEMAS,
  paths: {
    '/me': {
      get: operation({
        summary: 'Get own profile',
        description:
          'Works for **any** signed-in account, also an unverified one during its grace period ' +
          '(the only route that does), so the client can show the verification countdown.',
        auth: DOCS_AUTH.BEARER,
        responses: {
          [HTTP_STATUS.OK]: successResponse({
            description: 'Own profile with its email verification status.',
            message: USER_MESSAGES.PROFILE_FETCHED,
            dataSchema: schemaRef('UserWithEmailVerification'),
            data: { ...USER_EXAMPLE, emailVerification: VERIFIED_STATUS_EXAMPLE },
          }),
        },
        errors: [...TOKEN_ERRORS, ERRORS.OWN_ACCOUNT_GONE, ...API_ERRORS],
      }),
      patch: operation({
        summary: 'Update own profile',
        description:
          'Only `name` and the address/phone fields. Email, password and account type are not ' +
          'accepted here (unknown fields are dropped). Send at least one field.',
        auth: DOCS_AUTH.BEARER,
        requestBody: requestBody({
          schema: PROFILE_BODY_SCHEMA,
          example: {
            name: 'Jane Doe',
            city: 'Bengaluru',
            countryCode: '+91',
            phoneNumber: '9876543210',
          },
        }),
        responses: {
          [HTTP_STATUS.OK]: successResponse({
            description: 'The updated profile.',
            message: USER_MESSAGES.PROFILE_UPDATED,
            dataSchema: USER_DATA,
            data: USER_EXAMPLE,
          }),
        },
        errors: [
          ...BODY_ERRORS,
          ...VERIFIED_TOKEN_ERRORS,
          ERRORS.OWN_ACCOUNT_GONE,
          ERRORS.EMPTY_PATCH,
          validationCase('Empty string (use `null` to clear)', [
            {
              location: 'body',
              field: 'postalCode',
              message: 'postalCode is not allowed to be empty',
            },
          ]),
          ERRORS.PHONE_PAIR,
          ERRORS.PHONE_PAIR_NULL,
          ...API_ERRORS,
        ],
      }),
    },
    '/': {
      get: operation({
        summary: 'List users (admin)',
        description: 'Paginated, sortable, searchable. Deleted accounts are never listed.',
        auth: DOCS_AUTH.BEARER,
        parameters: [
          queryParam(
            'page',
            { type: 'integer', minimum: 1, default: PAGINATION.DEFAULT_PAGE },
            'Page number, from 1.',
          ),
          queryParam(
            'limit',
            {
              type: 'integer',
              minimum: 1,
              maximum: PAGINATION.MAX_LIMIT,
              default: PAGINATION.DEFAULT_LIMIT,
            },
            'Page size.',
          ),
          queryParam(
            'sortBy',
            {
              type: 'string',
              enum: Object.keys(USER_SORTABLE_FIELDS),
              default: USER_DEFAULT_SORT_BY,
            },
            'Sort field (ties broken by id).',
          ),
          queryParam(
            'sortOrder',
            { type: 'string', enum: Object.values(SORT_ORDER), default: SORT_ORDER.DESC },
            'Sort direction.',
          ),
          queryParam(
            'search',
            { type: 'string', maxLength: USER_LIMITS.SEARCH_MAX },
            'Case-insensitive match on name or email.',
          ),
          queryParam(
            'accountType',
            { type: 'string', enum: [...ACCOUNT_TYPE_VALUES] },
            'Only this account type.',
          ),
          queryParam('isActive', { type: 'boolean' }, 'Only active (`true`) or inactive accounts.'),
        ],
        responses: {
          [HTTP_STATUS.OK]: successResponse({
            description: 'One page of users, with pagination `meta`.',
            message: USER_MESSAGES.LISTED,
            dataSchema: { type: 'array', items: USER_DATA },
            data: [USER_EXAMPLE, ADMIN_EXAMPLE],
            meta: {
              page: 1,
              limit: 20,
              total: 2,
              totalPages: 1,
              hasNextPage: false,
              hasPrevPage: false,
            },
          }),
        },
        errors: [
          ...ADMIN_TOKEN_ERRORS,
          validationCase('Bad query values', [
            {
              location: 'query',
              field: 'limit',
              message: 'limit must be less than or equal to 100',
            },
            {
              location: 'query',
              field: 'sortBy',
              message: `sortBy must be one of [${Object.keys(USER_SORTABLE_FIELDS).join(', ')}]`,
            },
          ]),
          ...API_ERRORS,
        ],
      }),
      post: operation({
        summary: 'Create an account (admin)',
        description:
          'Any account type. The account starts **unverified** (no verification email is sent).',
        auth: DOCS_AUTH.BEARER,
        requestBody: requestBody({
          schema: CREATE_BODY_SCHEMA,
          example: {
            email: 'new.instructor@example.com',
            password: 'Secret123',
            name: 'New Instructor',
            accountType: ACCOUNT_TYPES.USER,
            isActive: true,
            country: 'India',
          },
        }),
        responses: {
          [HTTP_STATUS.CREATED]: successResponse({
            description: 'The created account.',
            message: USER_MESSAGES.CREATED,
            dataSchema: USER_DATA,
            data: { ...NEW_USER_EXAMPLE, country: 'India' },
          }),
        },
        errors: [
          ...BODY_ERRORS,
          ...ADMIN_TOKEN_ERRORS,
          ERRORS.EMAIL_TAKEN,
          validationCase('Missing or invalid fields', [
            { location: 'body', field: 'email', message: 'email must be a valid email' },
            {
              location: 'body',
              field: 'password',
              message: 'password length must be at least 8 characters long',
            },
            {
              location: 'body',
              field: 'password',
              message:
                'password must contain at least one lowercase letter, one uppercase letter and one digit',
            },
            { location: 'body', field: 'name', message: 'name is required' },
          ]),
          ERRORS.PHONE_PAIR,
          ...API_ERRORS,
        ],
      }),
    },
    '/{id}': {
      get: operation({
        summary: 'Get an account (admin)',
        auth: DOCS_AUTH.BEARER,
        parameters: [ID_PARAM],
        responses: {
          [HTTP_STATUS.OK]: successResponse({
            description: 'The account.',
            message: USER_MESSAGES.FETCHED,
            dataSchema: USER_DATA,
            data: USER_EXAMPLE,
          }),
        },
        errors: [...ADMIN_TOKEN_ERRORS, ERRORS.NOT_FOUND, ERRORS.INVALID_ID, ...API_ERRORS],
      }),
      patch: operation({
        summary: 'Update an account (admin)',
        description:
          'Not the password (that goes through the auth flows). Changing `email` marks it ' +
          'unverified. An admin cannot change their **own** `accountType` or `isActive`. Send at ' +
          'least one field.',
        auth: DOCS_AUTH.BEARER,
        parameters: [ID_PARAM],
        requestBody: requestBody({
          schema: UPDATE_BODY_SCHEMA,
          example: { accountType: ACCOUNT_TYPES.ADMIN, isActive: true },
        }),
        responses: {
          [HTTP_STATUS.OK]: successResponse({
            description: 'The updated account.',
            message: USER_MESSAGES.UPDATED,
            dataSchema: USER_DATA,
            data: { ...USER_EXAMPLE, accountType: ACCOUNT_TYPES.ADMIN },
          }),
        },
        errors: [
          ...BODY_ERRORS,
          ...ADMIN_TOKEN_ERRORS,
          errorCase(
            HTTP_STATUS.FORBIDDEN,
            ERROR_CODES.FORBIDDEN,
            USER_MESSAGES.CANNOT_CHANGE_OWN_ACCESS,
            'Admin changing their own `accountType` / `isActive`',
          ),
          ERRORS.NOT_FOUND,
          ERRORS.EMAIL_TAKEN,
          ERRORS.INVALID_ID,
          validationCase('Invalid fields', [
            { location: 'body', field: 'email', message: 'email must be a valid email' },
            {
              location: 'body',
              field: 'accountType',
              message: `accountType must be one of [${ACCOUNT_TYPE_VALUES.join(', ')}]`,
            },
          ]),
          ERRORS.EMPTY_PATCH,
          ERRORS.PHONE_PAIR,
          ...API_ERRORS,
        ],
      }),
      delete: operation({
        summary: 'Delete an account (admin)',
        description: 'Soft delete: the account disappears from every read. Not your own account.',
        auth: DOCS_AUTH.BEARER,
        parameters: [ID_PARAM],
        responses: {
          [HTTP_STATUS.NO_CONTENT]: noContentResponse('Deleted. No body.'),
        },
        errors: [
          ...ADMIN_TOKEN_ERRORS,
          errorCase(
            HTTP_STATUS.FORBIDDEN,
            ERROR_CODES.FORBIDDEN,
            USER_MESSAGES.CANNOT_DELETE_SELF,
            'Admin deleting their own account',
          ),
          ERRORS.NOT_FOUND,
          ERRORS.INVALID_ID,
          ...API_ERRORS,
        ],
      }),
    },
  },
});
