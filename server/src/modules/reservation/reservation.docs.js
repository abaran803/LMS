/**
 * OpenAPI docs of the `/reservations` routes (`reservation.routes.js`). Paths are relative to the
 * module's mount path; the `docs` module prefixes them. Keep this file in sync with the routes,
 * the joi schemas in `reservation.validation.js` and the errors thrown by `ReservationService`.
 */
import { API_ERRORS, BODY_ERRORS, VERIFIED_TOKEN_ERRORS } from '#common/docs/openapi.components.js';
import {
  DOCS_AUTH,
  errorCase,
  operation,
  pathParam,
  requestBody,
  schemaRef,
  successResponse,
  validationCase,
} from '#common/docs/openapi.helper.js';
import { AUTH_MESSAGES, ERROR_CODES, HTTP_STATUS } from '#common/constants/index.js';
import { LOAN_RULES, RESERVATION_STATUSES } from '#modules/borrow/borrow.constants.js';

import { RESERVATION_MESSAGES, RESERVATION_RULES } from './reservation.constants.js';

// ---------------------------------------------------------------------------------------------
// Component schemas (response side)
// ---------------------------------------------------------------------------------------------

const uuid = (example) => ({ type: 'string', format: 'uuid', example });
const dateTime = (example) => ({ type: 'string', format: 'date-time', example });

const RESERVATION_DOC_SCHEMAS = Object.freeze({
  ReservationUser: {
    type: 'object',
    description: 'The user who reserved the book (a summary of `User`).',
    required: ['id', 'name', 'email'],
    properties: {
      id: uuid('5d2c8e41-9f3a-4b7c-8e1d-6a4b2c9f0e37'),
      name: { type: 'string', example: 'Asha Verma' },
      email: { type: 'string', format: 'email', example: 'asha@example.com' },
    },
  },
  Reservation: {
    type: 'object',
    description:
      'A book set aside for one user. `active` until the user borrows it (`collected`), cancels ' +
      `it (\`cancelled\`) or does not collect it within ${RESERVATION_RULES.HOLD_PERIOD_DAYS} ` +
      'days (`expired`).',
    required: [
      'id',
      'status',
      'dateReserved',
      'expiresAt',
      'closedAt',
      'createdAt',
      'updatedAt',
      'book',
      'reservedBy',
    ],
    properties: {
      id: uuid('a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d'),
      status: {
        type: 'string',
        enum: Object.values(RESERVATION_STATUSES),
        example: RESERVATION_STATUSES.ACTIVE,
      },
      dateReserved: dateTime('2026-12-14T10:00:00.000Z'),
      expiresAt: {
        ...dateTime('2027-01-13T10:00:00.000Z'),
        description: `${RESERVATION_RULES.HOLD_PERIOD_DAYS} days after \`dateReserved\`: borrow the book before then.`,
      },
      closedAt: {
        ...dateTime(null),
        nullable: true,
        description: 'When it stopped being `active`; `null` while active.',
      },
      createdAt: dateTime('2026-12-14T10:00:00.000Z'),
      updatedAt: dateTime('2026-12-14T10:00:00.000Z'),
      book: schemaRef('Book'),
      reservedBy: schemaRef('ReservationUser'),
    },
  },
});

// ---------------------------------------------------------------------------------------------
// Examples
// ---------------------------------------------------------------------------------------------

const RESERVATION_EXAMPLE = Object.freeze({
  id: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
  status: RESERVATION_STATUSES.ACTIVE,
  dateReserved: '2026-12-14T10:00:00.000Z',
  expiresAt: '2027-01-13T10:00:00.000Z',
  closedAt: null,
  createdAt: '2026-12-14T10:00:00.000Z',
  updatedAt: '2026-12-14T10:00:00.000Z',
  book: {
    id: '3f8a2c71-6b4e-4d19-a0c5-7e2b9d1f4a86',
    title: 'The Pragmatic Programmer',
    author: 'David Thomas, Andrew Hunt',
    isbn: '9780135957059',
    publisher: 'Addison-Wesley',
    publishedYear: 2019,
    genre: 'Software Engineering',
    description: 'A guide to pragmatic software development practices.',
    isAvailable: false,
    createdAt: '2026-12-08T10:00:00.000Z',
    updatedAt: '2026-12-14T10:00:00.000Z',
  },
  reservedBy: {
    id: '5d2c8e41-9f3a-4b7c-8e1d-6a4b2c9f0e37',
    name: 'Asha Verma',
    email: 'asha@example.com',
  },
});

const CANCELLED_RESERVATION_EXAMPLE = Object.freeze({
  ...RESERVATION_EXAMPLE,
  status: RESERVATION_STATUSES.CANCELLED,
  closedAt: '2026-12-16T15:30:00.000Z',
  updatedAt: '2026-12-16T15:30:00.000Z',
  book: {
    ...RESERVATION_EXAMPLE.book,
    isAvailable: true,
    updatedAt: '2026-12-16T15:30:00.000Z',
  },
});

const RESERVATION_ID_PARAM = pathParam(
  'id',
  { type: 'string', format: 'uuid', example: RESERVATION_EXAMPLE.id },
  'Reservation id.',
);

const conflict = (message, summary) =>
  errorCase(HTTP_STATUS.CONFLICT, ERROR_CODES.CONFLICT, message, summary);

// ---------------------------------------------------------------------------------------------
// Paths
// ---------------------------------------------------------------------------------------------

export default Object.freeze({
  tag: {
    name: 'Reservations',
    description:
      'Setting a book aside for yourself, so nobody else can borrow it. Borrow it (`POST /loans`) ' +
      `within ${RESERVATION_RULES.HOLD_PERIOD_DAYS} days, or the reservation expires.`,
  },
  schemas: RESERVATION_DOC_SCHEMAS,
  paths: {
    '/me': {
      get: operation({
        summary: 'List my reservations',
        description:
          "The signed-in user's active reservations, each with its book, soonest to expire " +
          `first. At most ${LOAN_RULES.MAX_OPEN_LOANS}, so there is no pagination; an empty ` +
          'array when the user has none. Collected, cancelled and expired reservations are not ' +
          'included, nor one past `expiresAt` that has not been marked `expired` yet.',
        auth: DOCS_AUTH.BEARER,
        responses: {
          [HTTP_STATUS.OK]: successResponse({
            description: 'Active reservations, soonest to expire first.',
            message: RESERVATION_MESSAGES.MY_RESERVATIONS_LISTED,
            dataSchema: { type: 'array', items: schemaRef('Reservation') },
            data: [RESERVATION_EXAMPLE],
          }),
        },
        errors: [...VERIFIED_TOKEN_ERRORS, ...API_ERRORS],
      }),
    },
    '/': {
      post: operation({
        summary: 'Reserve a book',
        description:
          'Any signed-in, verified user, always for themselves. Only an available book can be ' +
          'reserved; it becomes unavailable to everyone else until the user borrows it ' +
          `(\`POST /loans\` collects the reservation) or the reservation expires after ` +
          `${RESERVATION_RULES.HOLD_PERIOD_DAYS} days. Reservations count toward the ` +
          `${LOAN_RULES.MAX_OPEN_LOANS}-book limit together with open loans. Refused while the ` +
          'user has an overdue book or unpaid fines, already has or has reserved this book, or ' +
          `already holds ${LOAN_RULES.MAX_OPEN_LOANS} books, and when the book is lent out or ` +
          'reserved. An expired reservation frees its book the next time someone reserves or ' +
          'borrows it.',
        auth: DOCS_AUTH.BEARER,
        requestBody: requestBody({
          schema: {
            type: 'object',
            required: ['bookId'],
            properties: {
              bookId: { ...uuid(RESERVATION_EXAMPLE.book.id), description: 'The book to reserve.' },
            },
          },
          example: { bookId: RESERVATION_EXAMPLE.book.id },
        }),
        responses: {
          [HTTP_STATUS.CREATED]: successResponse({
            description: 'The new reservation, with its book and the reserver.',
            message: RESERVATION_MESSAGES.RESERVED,
            dataSchema: schemaRef('Reservation'),
            data: RESERVATION_EXAMPLE,
          }),
        },
        errors: [
          ...BODY_ERRORS,
          ...VERIFIED_TOKEN_ERRORS,
          errorCase(
            HTTP_STATUS.UNAUTHORIZED,
            ERROR_CODES.TOKEN_INVALID,
            AUTH_MESSAGES.TOKEN_INVALID,
            'The account was deleted after the access token was issued',
          ),
          errorCase(
            HTTP_STATUS.FORBIDDEN,
            ERROR_CODES.FORBIDDEN,
            RESERVATION_MESSAGES.ACCOUNT_INACTIVE,
            'The account was deactivated after the access token was issued',
          ),
          errorCase(
            HTTP_STATUS.NOT_FOUND,
            ERROR_CODES.NOT_FOUND,
            RESERVATION_MESSAGES.BOOK_NOT_FOUND,
            'No such book, or it was deleted',
          ),
          conflict(RESERVATION_MESSAGES.ALREADY_BORROWED, 'The user has borrowed this book'),
          conflict(RESERVATION_MESSAGES.ALREADY_RESERVED, 'The user already reserved this book'),
          conflict(
            RESERVATION_MESSAGES.OVERDUE_LOANS,
            'One of the books the user holds is past its due date',
          ),
          conflict(RESERVATION_MESSAGES.UNPAID_FINES, 'The user has at least one unpaid fine'),
          conflict(
            RESERVATION_MESSAGES.LIMIT_REACHED,
            `The user's open loans and active reservations add up to ${LOAN_RULES.MAX_OPEN_LOANS}`,
          ),
          conflict(
            RESERVATION_MESSAGES.BOOK_UNAVAILABLE,
            'Someone has borrowed or reserved the book',
          ),
          validationCase('Missing or invalid `bookId`', [
            { location: 'body', field: 'bookId', message: 'bookId must be a valid GUID' },
          ]),
          ...API_ERRORS,
        ],
      }),
    },
    '/{id}/cancel': {
      post: operation({
        summary: 'Cancel a reservation',
        description:
          "The reserver cancels their own reservation; an admin may cancel anyone's. Only an " +
          '`active` reservation can be cancelled: it becomes `cancelled` (`closedAt` set) and ' +
          'the book is available to everyone again. A reservation past `expiresAt` is marked ' +
          '`expired` instead (its book is freed all the same) and the cancel is refused. A ' +
          "deactivated or deleted user's reservation can still be cancelled.",
        auth: DOCS_AUTH.BEARER,
        parameters: [RESERVATION_ID_PARAM],
        responses: {
          [HTTP_STATUS.OK]: successResponse({
            description: 'The cancelled reservation, with its book (available again).',
            message: RESERVATION_MESSAGES.CANCELLED,
            dataSchema: schemaRef('Reservation'),
            data: CANCELLED_RESERVATION_EXAMPLE,
          }),
        },
        errors: [
          ...VERIFIED_TOKEN_ERRORS,
          errorCase(
            HTTP_STATUS.NOT_FOUND,
            ERROR_CODES.NOT_FOUND,
            RESERVATION_MESSAGES.RESERVATION_NOT_FOUND,
            'No such reservation, or (for a non-admin) it belongs to someone else',
          ),
          conflict(RESERVATION_MESSAGES.ALREADY_CANCELLED, 'The reservation was already cancelled'),
          conflict(
            RESERVATION_MESSAGES.ALREADY_COLLECTED,
            'The reserver already borrowed the book',
          ),
          conflict(
            RESERVATION_MESSAGES.RESERVATION_EXPIRED,
            `The reservation was not collected within ${RESERVATION_RULES.HOLD_PERIOD_DAYS} days`,
          ),
          validationCase('Invalid reservation id', [
            { location: 'params', field: 'id', message: 'id must be a valid GUID' },
          ]),
          ...API_ERRORS,
        ],
      }),
    },
  },
});
