/**
 * OpenAPI docs of the `/auth` routes (`auth.routes.js`). Paths are relative to the module's
 * mount path; the `docs` module prefixes them. Keep this file in sync with the routes, the joi
 * schemas in `auth.validation.js` and the errors thrown by `AuthService`.
 */
import { AUTH_MESSAGES, BEARER_SCHEME, ERROR_CODES, HTTP_STATUS } from '#common/constants/index.js';
import {
  API_ERRORS,
  AUTH_LIMITED_API_ERRORS,
  BODY_ERRORS,
  VERIFIED_TOKEN_ERRORS,
} from '#common/docs/openapi.components.js';
import {
  DOCS_AUTH,
  errorCase,
  noContentResponse,
  operation,
  requestBody,
  schemaRef,
  successResponse,
  validationCase,
} from '#common/docs/openapi.helper.js';
import {
  NEW_USER_EXAMPLE,
  UNVERIFIED_STATUS_EXAMPLE,
  USER_EXAMPLE,
  USER_FIELD_DOCS,
  VERIFIED_STATUS_EXAMPLE,
} from '#modules/user/user.docs.js';
import { USER_MESSAGES } from '#modules/user/user.constants.js';

import { ACCOUNT_TOKEN_PATTERN, AUTH_LIMITS, AUTH_MODULE_MESSAGES } from './auth.constants.js';

// ---------------------------------------------------------------------------------------------
// Schemas and examples
// ---------------------------------------------------------------------------------------------

const AUTH_DOC_SCHEMAS = Object.freeze({
  AuthTokens: {
    type: 'object',
    required: ['accessToken', 'refreshToken', 'tokenType', 'expiresIn'],
    properties: {
      accessToken: {
        type: 'string',
        description: 'JWT for `Authorization: Bearer …` (the "Authorize" button).',
        example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI5YjJm…',
      },
      refreshToken: {
        type: 'string',
        description: 'JWT for `/auth/refresh` and `/auth/logout`. Works **once**.',
        example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI5YjJm…',
      },
      tokenType: { type: 'string', enum: [BEARER_SCHEME] },
      expiresIn: {
        type: 'integer',
        description: 'Access token lifetime in seconds.',
        example: 900,
      },
    },
  },
  AuthSession: {
    type: 'object',
    required: ['user', 'tokens'],
    properties: {
      user: schemaRef('UserWithEmailVerification'),
      tokens: schemaRef('AuthTokens'),
    },
  },
});

const TOKENS_EXAMPLE = Object.freeze({
  accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI5YjJm…',
  refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI5YjJm…',
  tokenType: BEARER_SCHEME,
  expiresIn: 900,
});

const ONE_TIME_TOKEN_EXAMPLE = 'q3Zk9Xw2Lr7Tn0Bv5Yc8Hd1Fg4Js6Mp2Ae9Ku3Wx7Rt0';

// ---------------------------------------------------------------------------------------------
// Fields
// ---------------------------------------------------------------------------------------------

const LOGIN_PASSWORD_DOC = {
  type: 'string',
  format: 'password',
  maxLength: AUTH_LIMITS.LOGIN_PASSWORD_MAX,
  description: 'Not checked against the current password rules, only bounded.',
  example: 'Secret123',
};

const REFRESH_TOKEN_DOC = {
  type: 'string',
  maxLength: AUTH_LIMITS.REFRESH_TOKEN_MAX,
  description: 'The `tokens.refreshToken` from login, register or the last refresh.',
  example: TOKENS_EXAMPLE.refreshToken,
};

const ACCOUNT_TOKEN_DOC = {
  type: 'string',
  maxLength: AUTH_LIMITS.ACCOUNT_TOKEN_MAX,
  pattern: ACCOUNT_TOKEN_PATTERN.source,
  description: 'The `?token=` value from the emailed link.',
  example: ONE_TIME_TOKEN_EXAMPLE,
};

const objectSchema = (properties) => ({
  type: 'object',
  required: Object.keys(properties),
  properties,
});

// ---------------------------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------------------------

const ERRORS = Object.freeze({
  INACTIVE: errorCase(
    HTTP_STATUS.FORBIDDEN,
    ERROR_CODES.FORBIDDEN,
    AUTH_MODULE_MESSAGES.ACCOUNT_INACTIVE,
    'Account deactivated',
  ),
  GRACE_PERIOD_OVER: errorCase(
    HTTP_STATUS.FORBIDDEN,
    ERROR_CODES.EMAIL_NOT_VERIFIED,
    AUTH_MODULE_MESSAGES.GRACE_PERIOD_OVER,
    'Email unverified and the 3-day grace period is over',
    { deadline: '2026-12-04T08:00:00.000Z' },
  ),
  REFRESH_INVALID: errorCase(
    HTTP_STATUS.UNAUTHORIZED,
    ERROR_CODES.TOKEN_INVALID,
    AUTH_MESSAGES.TOKEN_INVALID,
    'Not a valid refresh token, unknown, already used (the session is then revoked), or the account was deleted',
  ),
  REFRESH_EXPIRED: errorCase(
    HTTP_STATUS.UNAUTHORIZED,
    ERROR_CODES.TOKEN_EXPIRED,
    AUTH_MESSAGES.TOKEN_EXPIRED,
    'Refresh token expired: log in again',
  ),
  ACCOUNT_TOKEN_INVALID: errorCase(
    HTTP_STATUS.BAD_REQUEST,
    ERROR_CODES.ACCOUNT_TOKEN_INVALID,
    AUTH_MODULE_MESSAGES.ACCOUNT_TOKEN_INVALID,
    'Link token unknown, already used, expired, replaced by a newer link, or the email changed',
  ),
  ACCOUNT_TOKEN_FORMAT: validationCase('Token missing or malformed', [
    { location: 'body', field: 'token', message: 'token is not a valid token' },
  ]),
  EMAIL_INVALID: validationCase('Missing or invalid email', [
    { location: 'body', field: 'email', message: 'email must be a valid email' },
  ]),
  REFRESH_MISSING: validationCase('`refreshToken` missing', [
    { location: 'body', field: 'refreshToken', message: 'refreshToken is required' },
  ]),
});

const EMAIL_LINK_BODY = requestBody({
  schema: objectSchema({ email: USER_FIELD_DOCS.email }),
  example: { email: 'jane.doe@example.com' },
});

// ---------------------------------------------------------------------------------------------
// Paths
// ---------------------------------------------------------------------------------------------

export default Object.freeze({
  tag: {
    name: 'Auth',
    description:
      'Sign-up, sign-in, sessions (refresh token rotation), email verification and password ' +
      'reset. Register, login, change password and the four email-link routes are limited to ' +
      '10 requests per 15 minutes per IP.',
  },
  schemas: AUTH_DOC_SCHEMAS,
  paths: {
    '/register': {
      post: operation({
        summary: 'Register',
        description:
          'Creates a `user` account (any `accountType` sent is ignored), signs it in and emails ' +
          'a verification link (valid 24 h). The account is **unverified**: its access token ' +
          'only works on `GET /users/me` until the email is verified, and it may sign in for 3 ' +
          'days. Then verify the email and call `/auth/refresh` for an unrestricted token.',
        auth: DOCS_AUTH.NONE,
        requestBody: requestBody({
          schema: objectSchema({
            email: USER_FIELD_DOCS.email,
            password: USER_FIELD_DOCS.password,
            name: USER_FIELD_DOCS.name,
          }),
          example: { email: 'jane.doe@example.com', password: 'Secret123', name: 'Jane Doe' },
        }),
        responses: {
          [HTTP_STATUS.CREATED]: successResponse({
            description: 'Account created and signed in (restricted token).',
            message: AUTH_MODULE_MESSAGES.REGISTERED,
            dataSchema: schemaRef('AuthSession'),
            data: {
              user: { ...NEW_USER_EXAMPLE, emailVerification: UNVERIFIED_STATUS_EXAMPLE },
              tokens: TOKENS_EXAMPLE,
            },
          }),
        },
        errors: [
          ...BODY_ERRORS,
          errorCase(
            HTTP_STATUS.CONFLICT,
            ERROR_CODES.CONFLICT,
            USER_MESSAGES.EMAIL_TAKEN,
            'Email already registered',
          ),
          validationCase('Missing or invalid fields', [
            { location: 'body', field: 'email', message: 'email must be a valid email' },
            {
              location: 'body',
              field: 'password',
              message:
                'password must contain at least one lowercase letter, one uppercase letter and one digit',
            },
            { location: 'body', field: 'name', message: 'name is required' },
          ]),
          ...AUTH_LIMITED_API_ERRORS,
        ],
      }),
    },
    '/login': {
      post: operation({
        summary: 'Log in',
        description:
          'Starts a new session. The same 401 for an unknown email and a wrong password. An ' +
          'unverified account within its grace period gets a restricted token (see Register).',
        auth: DOCS_AUTH.NONE,
        requestBody: requestBody({
          schema: objectSchema({ email: USER_FIELD_DOCS.email, password: LOGIN_PASSWORD_DOC }),
          example: { email: 'jane.doe@example.com', password: 'Secret123' },
        }),
        responses: {
          [HTTP_STATUS.OK]: successResponse({
            description: 'Signed in.',
            message: AUTH_MODULE_MESSAGES.LOGGED_IN,
            dataSchema: schemaRef('AuthSession'),
            data: {
              user: { ...USER_EXAMPLE, emailVerification: VERIFIED_STATUS_EXAMPLE },
              tokens: TOKENS_EXAMPLE,
            },
          }),
        },
        errors: [
          ...BODY_ERRORS,
          errorCase(
            HTTP_STATUS.UNAUTHORIZED,
            ERROR_CODES.INVALID_CREDENTIALS,
            AUTH_MODULE_MESSAGES.INVALID_CREDENTIALS,
            'Unknown email or wrong password',
          ),
          ERRORS.INACTIVE,
          ERRORS.GRACE_PERIOD_OVER,
          validationCase('Missing fields', [
            { location: 'body', field: 'email', message: 'email is required' },
            { location: 'body', field: 'password', message: 'password is required' },
          ]),
          ...AUTH_LIMITED_API_ERRORS,
        ],
      }),
    },
    '/refresh': {
      post: operation({
        summary: 'Refresh tokens',
        description:
          'Exchanges a refresh token for a new pair; the one sent stops working (rotation). ' +
          'Sending an already used refresh token again revokes the whole session. The new access ' +
          'token reflects the current email verification status.',
        auth: DOCS_AUTH.NONE,
        requestBody: requestBody({
          schema: objectSchema({ refreshToken: REFRESH_TOKEN_DOC }),
          example: { refreshToken: TOKENS_EXAMPLE.refreshToken },
        }),
        responses: {
          [HTTP_STATUS.OK]: successResponse({
            description: 'A new token pair.',
            message: AUTH_MODULE_MESSAGES.REFRESHED,
            dataSchema: objectSchema({ tokens: schemaRef('AuthTokens') }),
            data: { tokens: TOKENS_EXAMPLE },
          }),
        },
        errors: [
          ...BODY_ERRORS,
          ERRORS.REFRESH_INVALID,
          ERRORS.REFRESH_EXPIRED,
          ERRORS.INACTIVE,
          ERRORS.GRACE_PERIOD_OVER,
          ERRORS.REFRESH_MISSING,
          ...API_ERRORS,
        ],
      }),
    },
    '/logout': {
      post: operation({
        summary: 'Log out',
        description:
          'Revokes the session of the given refresh token. No access token needed (works after ' +
          'it expired). Idempotent for an unknown or already revoked token.',
        auth: DOCS_AUTH.NONE,
        requestBody: requestBody({
          schema: objectSchema({ refreshToken: REFRESH_TOKEN_DOC }),
          example: { refreshToken: TOKENS_EXAMPLE.refreshToken },
        }),
        responses: {
          [HTTP_STATUS.NO_CONTENT]: noContentResponse('Logged out. No body.'),
        },
        errors: [
          ...BODY_ERRORS,
          errorCase(
            HTTP_STATUS.UNAUTHORIZED,
            ERROR_CODES.TOKEN_INVALID,
            AUTH_MESSAGES.TOKEN_INVALID,
            'Not a valid refresh token (bad signature, wrong type)',
          ),
          ERRORS.REFRESH_EXPIRED,
          ERRORS.REFRESH_MISSING,
          ...API_ERRORS,
        ],
      }),
    },
    '/password': {
      patch: operation({
        summary: 'Change password',
        description:
          'Signs out every **other** session (their refresh tokens are revoked). Access tokens ' +
          'already issued work until they expire.',
        auth: DOCS_AUTH.BEARER,
        requestBody: requestBody({
          schema: objectSchema({
            currentPassword: { ...LOGIN_PASSWORD_DOC, example: 'Secret123' },
            newPassword: {
              ...USER_FIELD_DOCS.password,
              description: `${USER_FIELD_DOCS.password.description} Must differ from \`currentPassword\`.`,
              example: 'NewSecret456',
            },
          }),
          example: { currentPassword: 'Secret123', newPassword: 'NewSecret456' },
        }),
        responses: {
          [HTTP_STATUS.NO_CONTENT]: noContentResponse('Password changed. No body.'),
        },
        errors: [
          ...BODY_ERRORS,
          errorCase(
            HTTP_STATUS.BAD_REQUEST,
            ERROR_CODES.BAD_REQUEST,
            AUTH_MODULE_MESSAGES.INCORRECT_CURRENT_PASSWORD,
            '`currentPassword` is wrong',
          ),
          ...VERIFIED_TOKEN_ERRORS,
          errorCase(
            HTTP_STATUS.UNAUTHORIZED,
            ERROR_CODES.TOKEN_INVALID,
            AUTH_MESSAGES.TOKEN_INVALID,
            'Account deleted while the access token is still valid',
          ),
          ERRORS.INACTIVE,
          validationCase('New password same as the current one, or too weak', [
            {
              location: 'body',
              field: 'newPassword',
              message: AUTH_MODULE_MESSAGES.PASSWORD_UNCHANGED,
            },
          ]),
          ...AUTH_LIMITED_API_ERRORS,
        ],
      }),
    },
    '/verify-email': {
      post: operation({
        summary: 'Verify email',
        description:
          'With the token from the verification link (`<CLIENT_URL>/verify-email?token=…`). Then ' +
          'call `/auth/refresh` to get an access token that works everywhere.',
        auth: DOCS_AUTH.NONE,
        requestBody: requestBody({
          schema: objectSchema({ token: ACCOUNT_TOKEN_DOC }),
          example: { token: ONE_TIME_TOKEN_EXAMPLE },
        }),
        responses: {
          [HTTP_STATUS.OK]: successResponse({
            description: 'Email verified (also when it already was).',
            message: AUTH_MODULE_MESSAGES.EMAIL_VERIFIED,
          }),
        },
        errors: [
          ...BODY_ERRORS,
          ERRORS.ACCOUNT_TOKEN_INVALID,
          ERRORS.ACCOUNT_TOKEN_FORMAT,
          ...AUTH_LIMITED_API_ERRORS,
        ],
      }),
    },
    '/verify-email/resend': {
      post: operation({
        summary: 'Resend verification email',
        description:
          'Emails a new link if the account exists, is active and unverified (at most one per ' +
          'minute; the previous link stops working). Always the same answer, so it does not ' +
          'reveal whether the email is registered.',
        auth: DOCS_AUTH.NONE,
        requestBody: EMAIL_LINK_BODY,
        responses: {
          [HTTP_STATUS.OK]: successResponse({
            description: 'Request accepted (whether or not an email was sent).',
            message: AUTH_MODULE_MESSAGES.VERIFICATION_EMAIL_REQUESTED,
          }),
        },
        errors: [...BODY_ERRORS, ERRORS.EMAIL_INVALID, ...AUTH_LIMITED_API_ERRORS],
      }),
    },
    '/forgot-password': {
      post: operation({
        summary: 'Request a password reset',
        description:
          'Emails a reset link (`<CLIENT_URL>/reset-password?token=…`, valid 1 h) if the account ' +
          'exists and is active (at most one per minute). Always the same answer.',
        auth: DOCS_AUTH.NONE,
        requestBody: EMAIL_LINK_BODY,
        responses: {
          [HTTP_STATUS.OK]: successResponse({
            description: 'Request accepted (whether or not an email was sent).',
            message: AUTH_MODULE_MESSAGES.PASSWORD_RESET_REQUESTED,
          }),
        },
        errors: [...BODY_ERRORS, ERRORS.EMAIL_INVALID, ...AUTH_LIMITED_API_ERRORS],
      }),
    },
    '/reset-password': {
      post: operation({
        summary: 'Reset password',
        description:
          'With the token from the reset link. Also marks the email verified, and signs out ' +
          '**every** session.',
        auth: DOCS_AUTH.NONE,
        requestBody: requestBody({
          schema: objectSchema({ token: ACCOUNT_TOKEN_DOC, password: USER_FIELD_DOCS.password }),
          example: { token: ONE_TIME_TOKEN_EXAMPLE, password: 'NewSecret456' },
        }),
        responses: {
          [HTTP_STATUS.NO_CONTENT]: noContentResponse('Password reset. No body.'),
        },
        errors: [
          ...BODY_ERRORS,
          ERRORS.ACCOUNT_TOKEN_INVALID,
          ERRORS.INACTIVE,
          validationCase('Missing token or weak password', [
            { location: 'body', field: 'token', message: 'token is required' },
            {
              location: 'body',
              field: 'password',
              message: 'password length must be at least 8 characters long',
            },
          ]),
          ...AUTH_LIMITED_API_ERRORS,
        ],
      }),
    },
  },
});
