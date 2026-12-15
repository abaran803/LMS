/**
 * OpenAPI docs of the `/loans` routes (`borrow.routes.js`). Paths are relative to the module's
 * mount path; the `docs` module prefixes them. Keep this file in sync with the routes, the joi
 * schemas in `borrow.validation.js` and the errors thrown by `BorrowService`.
 */
import { API_ERRORS, BODY_ERRORS, VERIFIED_TOKEN_ERRORS } from '#common/docs/openapi.components.js';
import {
  DOCS_AUTH,
  errorCase,
  operation,
  pathParam,
  queryParam,
  requestBody,
  schemaRef,
  successResponse,
  validationCase,
} from '#common/docs/openapi.helper.js';
import {
  AUTH_MESSAGES,
  ERROR_CODES,
  HTTP_STATUS,
  PAGINATION,
  SORT_ORDER,
} from '#common/constants/index.js';

import {
  BORROW_MESSAGES,
  FINE_DEFAULT_SORT_BY,
  FINE_SORTABLE_FIELDS,
  FINE_STATUSES,
  LOAN_DEFAULT_SORT_BY,
  LOAN_HISTORY_STATUSES,
  LOAN_RULES,
  LOAN_SORTABLE_FIELDS,
} from './borrow.constants.js';

// ---------------------------------------------------------------------------------------------
// Component schemas (response side)
// ---------------------------------------------------------------------------------------------

const uuid = (example) => ({ type: 'string', format: 'uuid', example });
const dateTime = (example) => ({ type: 'string', format: 'date-time', example });

const BORROW_DOC_SCHEMAS = Object.freeze({
  LoanBook: {
    type: 'object',
    description: 'The borrowed book (a summary of `Book`).',
    required: ['id', 'title', 'author'],
    properties: {
      id: uuid('3f8a2c71-6b4e-4d19-a0c5-7e2b9d1f4a86'),
      title: { type: 'string', example: 'The Pragmatic Programmer' },
      author: { type: 'string', example: 'David Thomas, Andrew Hunt' },
      isbn: { type: 'string', nullable: true, example: '9780135957059' },
    },
  },
  Loan: {
    type: 'object',
    description: 'One borrowing of a book. Open while `returnedAt` is `null`.',
    required: [
      'id',
      'userId',
      'bookId',
      'borrowedAt',
      'dueAt',
      'renewalCount',
      'returnedAt',
      'createdAt',
      'updatedAt',
      'book',
    ],
    properties: {
      id: uuid('8b1e4f2a-3c5d-4e6f-9a7b-1c2d3e4f5a6b'),
      userId: uuid('5d2c8e41-9f3a-4b7c-8e1d-6a4b2c9f0e37'),
      bookId: uuid('3f8a2c71-6b4e-4d19-a0c5-7e2b9d1f4a86'),
      borrowedAt: dateTime('2026-12-13T10:00:00.000Z'),
      dueAt: {
        ...dateTime('2026-12-28T10:00:00.000Z'),
        description: `${LOAN_RULES.LOAN_PERIOD_DAYS} days after \`borrowedAt\`; each renewal moves it ${LOAN_RULES.LOAN_PERIOD_DAYS} days forward.`,
      },
      renewalCount: {
        type: 'integer',
        minimum: 0,
        maximum: LOAN_RULES.MAX_RENEWALS,
        description: 'How many times the loan was renewed.',
        example: 0,
      },
      returnedAt: { ...dateTime(null), nullable: true },
      createdAt: dateTime('2026-12-13T10:00:00.000Z'),
      updatedAt: dateTime('2026-12-13T10:00:00.000Z'),
      book: schemaRef('LoanBook'),
    },
  },
  Fine: {
    type: 'object',
    description:
      `Charged when a book is returned late: Rs ${LOAN_RULES.FINE_PER_DAY} for every day, or ` +
      'part of a day, past `dueAt`. Unpaid while `paidAt` is `null`.',
    required: ['id', 'userId', 'loanId', 'amount', 'paidAt', 'createdAt', 'updatedAt'],
    properties: {
      id: uuid('c4d5e6f7-8a9b-4c0d-9e1f-2a3b4c5d6e7f'),
      userId: uuid('5d2c8e41-9f3a-4b7c-8e1d-6a4b2c9f0e37'),
      loanId: uuid('8b1e4f2a-3c5d-4e6f-9a7b-1c2d3e4f5a6b'),
      amount: {
        type: 'string',
        description: 'Rupees, as a decimal string (exact, never a float).',
        example: '40',
      },
      paidAt: { ...dateTime(null), nullable: true },
      createdAt: dateTime('2026-12-30T09:00:00.000Z'),
      updatedAt: dateTime('2026-12-30T09:00:00.000Z'),
    },
  },
  LoanHistoryEntry: {
    description: 'A loan in the borrowing history: the `Loan` with its fine.',
    allOf: [
      schemaRef('Loan'),
      {
        type: 'object',
        required: ['fine'],
        properties: {
          fine: {
            allOf: [schemaRef('Fine')],
            nullable: true,
            description: '`null` while the loan is open, or when the book came back on time.',
          },
        },
      },
    ],
  },
  FineWithLoan: {
    description: 'A fine in `GET /loans/fines`: the `Fine` with the loan it was charged for.',
    allOf: [
      schemaRef('Fine'),
      {
        type: 'object',
        required: ['loan'],
        properties: { loan: schemaRef('Loan') },
      },
    ],
  },
  AccruingFine: {
    type: 'object',
    description:
      'An overdue loan not returned yet, with the fine it would cost if the book came back now. ' +
      'Not charged (no `Fine` exists) until the book is returned; it grows by ' +
      `Rs ${LOAN_RULES.FINE_PER_DAY} for every day, or part of a day, past \`dueAt\`.`,
    required: ['loan', 'amount'],
    properties: {
      loan: schemaRef('Loan'),
      amount: {
        type: 'string',
        description: 'Rupees, as a decimal string.',
        example: String(3 * LOAN_RULES.FINE_PER_DAY),
      },
    },
  },
  FineSummary: {
    type: 'object',
    description:
      "What the user owes, over all their fines and open loans (not only this page's or " +
      "`status`'s). Amounts in rupees, as decimal strings.",
    required: ['unpaidCount', 'unpaidTotal', 'accruingTotal', 'accruing'],
    properties: {
      unpaidCount: { type: 'integer', minimum: 0, example: 1 },
      unpaidTotal: {
        type: 'string',
        description: 'Sum of the unpaid fines. Borrowing is blocked while it is not `0`.',
        example: String(2 * LOAN_RULES.FINE_PER_DAY),
      },
      accruingTotal: {
        type: 'string',
        description: 'Sum of `accruing`: an estimate, not charged yet.',
        example: String(3 * LOAN_RULES.FINE_PER_DAY),
      },
      accruing: {
        type: 'array',
        description: 'Overdue open loans, soonest due first; `[]` when none.',
        items: schemaRef('AccruingFine'),
      },
    },
  },
  FineListMeta: {
    description: 'Pagination `meta` plus the `summary` of what the user owes.',
    allOf: [
      schemaRef('PaginationMeta'),
      {
        type: 'object',
        required: ['summary'],
        properties: { summary: schemaRef('FineSummary') },
      },
    ],
  },
  LoanReturn: {
    type: 'object',
    required: ['loan', 'fine'],
    properties: {
      loan: schemaRef('Loan'),
      fine: {
        allOf: [schemaRef('Fine')],
        nullable: true,
        description: '`null` when the book came back on time.',
      },
    },
  },
});

// ---------------------------------------------------------------------------------------------
// Examples
// ---------------------------------------------------------------------------------------------

const LOAN_EXAMPLE = Object.freeze({
  id: '8b1e4f2a-3c5d-4e6f-9a7b-1c2d3e4f5a6b',
  userId: '5d2c8e41-9f3a-4b7c-8e1d-6a4b2c9f0e37',
  bookId: '3f8a2c71-6b4e-4d19-a0c5-7e2b9d1f4a86',
  borrowedAt: '2026-12-13T10:00:00.000Z',
  dueAt: '2026-12-28T10:00:00.000Z',
  renewalCount: 0,
  returnedAt: null,
  createdAt: '2026-12-13T10:00:00.000Z',
  updatedAt: '2026-12-13T10:00:00.000Z',
  book: {
    id: '3f8a2c71-6b4e-4d19-a0c5-7e2b9d1f4a86',
    title: 'The Pragmatic Programmer',
    author: 'David Thomas, Andrew Hunt',
    isbn: '9780135957059',
  },
});

const RETURNED_LOAN_EXAMPLE = Object.freeze({
  ...LOAN_EXAMPLE,
  returnedAt: '2026-12-30T09:00:00.000Z',
  updatedAt: '2026-12-30T09:00:00.000Z',
});

const RENEWED_LOAN_EXAMPLE = Object.freeze({
  ...LOAN_EXAMPLE,
  dueAt: '2027-01-12T10:00:00.000Z',
  renewalCount: 1,
  updatedAt: '2026-12-20T09:00:00.000Z',
});

const LATE_FINE_EXAMPLE = Object.freeze({
  id: 'c4d5e6f7-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
  userId: LOAN_EXAMPLE.userId,
  loanId: LOAN_EXAMPLE.id,
  amount: String(2 * LOAN_RULES.FINE_PER_DAY),
  paidAt: null,
  createdAt: RETURNED_LOAN_EXAMPLE.returnedAt,
  updatedAt: RETURNED_LOAN_EXAMPLE.returnedAt,
});

/** A second loan, past its due date and still out (for the accruing-fine example). */
const OVERDUE_LOAN_EXAMPLE = Object.freeze({
  ...LOAN_EXAMPLE,
  id: 'd1e2f3a4-b5c6-4d7e-8f90-a1b2c3d4e5f6',
  bookId: '7a6b5c4d-3e2f-4a1b-9c8d-7e6f5a4b3c2d',
  borrowedAt: '2026-11-27T10:00:00.000Z',
  dueAt: '2026-12-12T10:00:00.000Z',
  createdAt: '2026-11-27T10:00:00.000Z',
  updatedAt: '2026-11-27T10:00:00.000Z',
  book: {
    id: '7a6b5c4d-3e2f-4a1b-9c8d-7e6f5a4b3c2d',
    title: 'Designing Data-Intensive Applications',
    author: 'Martin Kleppmann',
    isbn: '9781449373320',
  },
});

const OTHER_USER_ID = '9e7d6c5b-4a39-4281-b7f6-e5d4c3b2a190';

const conflict = (message, summary) =>
  errorCase(HTTP_STATUS.CONFLICT, ERROR_CODES.CONFLICT, message, summary);

const LOAN_ID_PARAM = pathParam(
  'id',
  { type: 'string', format: 'uuid', example: LOAN_EXAMPLE.id },
  'Loan id.',
);

// ---------------------------------------------------------------------------------------------
// Paths
// ---------------------------------------------------------------------------------------------

export default Object.freeze({
  tag: {
    name: 'Loans',
    description:
      `Borrowing books. Each book is a single copy; a user may hold up to ` +
      `${LOAN_RULES.MAX_OPEN_LOANS} different books at a time, each for ` +
      `${LOAN_RULES.LOAN_PERIOD_DAYS} days.`,
  },
  schemas: BORROW_DOC_SCHEMAS,
  paths: {
    '/me': {
      get: operation({
        summary: 'List my open loans',
        description:
          "The signed-in user's open loans (not returned yet), each with its book, soonest due " +
          `first. At most ${LOAN_RULES.MAX_OPEN_LOANS}, so there is no pagination; an empty ` +
          'array when the user holds no books. Returned loans are not included.',
        auth: DOCS_AUTH.BEARER,
        responses: {
          [HTTP_STATUS.OK]: successResponse({
            description: 'Open loans, soonest due first.',
            message: BORROW_MESSAGES.MY_LOANS_LISTED,
            dataSchema: { type: 'array', items: schemaRef('Loan') },
            data: [LOAN_EXAMPLE],
          }),
        },
        errors: [...VERIFIED_TOKEN_ERRORS, ...API_ERRORS],
      }),
    },
    '/history': {
      get: operation({
        summary: 'Borrowing history',
        description:
          "A user's loans, open and returned, each with its book and its fine (`null` when it " +
          'cost none). Paginated and sortable. Anyone sees their own history; an admin may pass ' +
          "`userId` to see anyone's (an unknown `userId` gives an empty page). Open loans are " +
          'also listed by `GET /loans/me`.',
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
              enum: Object.keys(LOAN_SORTABLE_FIELDS),
              default: LOAN_DEFAULT_SORT_BY,
            },
            'Sort field (ties broken by id). Open loans (no `returnedAt`) come last in both ' +
              'directions when sorting by `returnedAt`.',
          ),
          queryParam(
            'sortOrder',
            { type: 'string', enum: Object.values(SORT_ORDER), default: SORT_ORDER.DESC },
            'Sort direction.',
          ),
          queryParam(
            'status',
            { type: 'string', enum: Object.values(LOAN_HISTORY_STATUSES) },
            'Only open (not returned) or only returned loans. Both when left out.',
          ),
          queryParam(
            'userId',
            { type: 'string', format: 'uuid', example: OTHER_USER_ID },
            'Admin only: whose history to list. Defaults to the signed-in user.',
          ),
        ],
        responses: {
          [HTTP_STATUS.OK]: successResponse({
            description: 'One page of loans, newest first, with pagination `meta`.',
            message: BORROW_MESSAGES.HISTORY_LISTED,
            dataSchema: { type: 'array', items: schemaRef('LoanHistoryEntry') },
            data: [{ ...RETURNED_LOAN_EXAMPLE, fine: LATE_FINE_EXAMPLE }],
            meta: {
              page: 1,
              limit: 20,
              total: 1,
              totalPages: 1,
              hasNextPage: false,
              hasPrevPage: false,
            },
          }),
        },
        errors: [
          ...VERIFIED_TOKEN_ERRORS,
          errorCase(
            HTTP_STATUS.FORBIDDEN,
            ERROR_CODES.FORBIDDEN,
            BORROW_MESSAGES.HISTORY_FORBIDDEN,
            "A non-admin passed another user's `userId`",
          ),
          validationCase('Bad query values', [
            {
              location: 'query',
              field: 'sortBy',
              message: `sortBy must be one of [${Object.keys(LOAN_SORTABLE_FIELDS).join(', ')}]`,
            },
            {
              location: 'query',
              field: 'userId',
              message: 'userId must be a valid GUID',
            },
          ]),
          ...API_ERRORS,
        ],
      }),
    },
    '/fines': {
      get: operation({
        summary: 'Fines',
        description:
          "A user's fines, paid and unpaid, each with the loan (and book) it was charged for. " +
          'Paginated and sortable. `meta.summary` adds what the user owes overall: the unpaid ' +
          'fines and an estimate for overdue books not returned yet (charged only when they come ' +
          "back). Anyone sees their own fines; an admin may pass `userId` to see anyone's (an " +
          'unknown `userId` gives an empty page).',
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
              enum: Object.keys(FINE_SORTABLE_FIELDS),
              default: FINE_DEFAULT_SORT_BY,
            },
            'Sort field (ties broken by id). Unpaid fines (no `paidAt`) come last in both ' +
              'directions when sorting by `paidAt`.',
          ),
          queryParam(
            'sortOrder',
            { type: 'string', enum: Object.values(SORT_ORDER), default: SORT_ORDER.DESC },
            'Sort direction.',
          ),
          queryParam(
            'status',
            { type: 'string', enum: Object.values(FINE_STATUSES) },
            'Only paid or only unpaid fines. Both when left out. Does not change `meta.summary`.',
          ),
          queryParam(
            'userId',
            { type: 'string', format: 'uuid', example: OTHER_USER_ID },
            'Admin only: whose fines to list. Defaults to the signed-in user.',
          ),
        ],
        responses: {
          [HTTP_STATUS.OK]: successResponse({
            description: 'One page of fines, newest first, with pagination and summary `meta`.',
            message: BORROW_MESSAGES.FINES_LISTED,
            dataSchema: { type: 'array', items: schemaRef('FineWithLoan') },
            data: [{ ...LATE_FINE_EXAMPLE, loan: RETURNED_LOAN_EXAMPLE }],
            metaSchema: schemaRef('FineListMeta'),
            meta: {
              page: 1,
              limit: 20,
              total: 1,
              totalPages: 1,
              hasNextPage: false,
              hasPrevPage: false,
              summary: {
                unpaidCount: 1,
                unpaidTotal: LATE_FINE_EXAMPLE.amount,
                accruingTotal: String(3 * LOAN_RULES.FINE_PER_DAY),
                accruing: [
                  { loan: OVERDUE_LOAN_EXAMPLE, amount: String(3 * LOAN_RULES.FINE_PER_DAY) },
                ],
              },
            },
          }),
        },
        errors: [
          ...VERIFIED_TOKEN_ERRORS,
          errorCase(
            HTTP_STATUS.FORBIDDEN,
            ERROR_CODES.FORBIDDEN,
            BORROW_MESSAGES.FINES_FORBIDDEN,
            "A non-admin passed another user's `userId`",
          ),
          validationCase('Bad query values', [
            {
              location: 'query',
              field: 'status',
              message: `status must be one of [${Object.values(FINE_STATUSES).join(', ')}]`,
            },
            {
              location: 'query',
              field: 'userId',
              message: 'userId must be a valid GUID',
            },
          ]),
          ...API_ERRORS,
        ],
      }),
    },
    '/': {
      post: operation({
        summary: 'Borrow a book',
        description:
          'Any signed-in, verified user, always for themselves. The loan is due ' +
          `${LOAN_RULES.LOAN_PERIOD_DAYS} days later and the book becomes unavailable. A book ` +
          'the user reserved is collected: the reservation is closed (`collected`) and becomes ' +
          'the loan. Refused while the user has an overdue book (not returned yet), has unpaid ' +
          `fines, already holds ${LOAN_RULES.MAX_OPEN_LOANS} books (open loans and active ` +
          'reservations together) or already has this one, and when the book is lent out or ' +
          'reserved by someone else. A reservation past its `expiresAt` no longer holds the book.',
        auth: DOCS_AUTH.BEARER,
        requestBody: requestBody({
          schema: {
            type: 'object',
            required: ['bookId'],
            properties: {
              bookId: { ...uuid(LOAN_EXAMPLE.bookId), description: 'The book to borrow.' },
            },
          },
          example: { bookId: LOAN_EXAMPLE.bookId },
        }),
        responses: {
          [HTTP_STATUS.CREATED]: successResponse({
            description: 'The new loan, with its book.',
            message: BORROW_MESSAGES.BORROWED,
            dataSchema: schemaRef('Loan'),
            data: LOAN_EXAMPLE,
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
            BORROW_MESSAGES.ACCOUNT_INACTIVE,
            'The account was deactivated after the access token was issued',
          ),
          errorCase(
            HTTP_STATUS.NOT_FOUND,
            ERROR_CODES.NOT_FOUND,
            BORROW_MESSAGES.BOOK_NOT_FOUND,
            'No such book, or it was deleted',
          ),
          conflict(BORROW_MESSAGES.ALREADY_BORROWED, 'The user already has this book'),
          conflict(
            BORROW_MESSAGES.OVERDUE_LOANS,
            'One of the books the user holds is past its due date',
          ),
          conflict(BORROW_MESSAGES.UNPAID_FINES, 'The user has at least one unpaid fine'),
          conflict(
            BORROW_MESSAGES.LOAN_LIMIT_REACHED,
            `The user's open loans and active reservations (other than this book's) add up to ${LOAN_RULES.MAX_OPEN_LOANS}`,
          ),
          conflict(
            BORROW_MESSAGES.BOOK_UNAVAILABLE,
            'Someone else has the book, or someone else reserved it',
          ),
          validationCase('Missing or invalid `bookId`', [
            { location: 'body', field: 'bookId', message: 'bookId must be a valid GUID' },
          ]),
          ...API_ERRORS,
        ],
      }),
    },
    '/{id}/return': {
      post: operation({
        summary: 'Return a book',
        description:
          "The borrower returns their own loan; an admin may return anyone's. Closes the loan " +
          '(`returnedAt`) and makes the book available again. A book returned after `dueAt` ' +
          `costs Rs ${LOAN_RULES.FINE_PER_DAY} for every day, or part of a day, it is late; the ` +
          'fine is created unpaid and returned as `fine` (`null` when on time). Unpaid fines ' +
          "block borrowing. A deactivated or deleted borrower's book can still be returned.",
        auth: DOCS_AUTH.BEARER,
        parameters: [LOAN_ID_PARAM],
        responses: {
          [HTTP_STATUS.OK]: successResponse({
            description: 'The closed loan and the fine it cost (here returned 2 days late).',
            message: BORROW_MESSAGES.RETURNED,
            dataSchema: schemaRef('LoanReturn'),
            data: { loan: RETURNED_LOAN_EXAMPLE, fine: LATE_FINE_EXAMPLE },
          }),
        },
        errors: [
          ...VERIFIED_TOKEN_ERRORS,
          errorCase(
            HTTP_STATUS.NOT_FOUND,
            ERROR_CODES.NOT_FOUND,
            BORROW_MESSAGES.LOAN_NOT_FOUND,
            'No such loan, or (for a non-admin) it belongs to someone else',
          ),
          conflict(BORROW_MESSAGES.ALREADY_RETURNED, 'The loan was already closed'),
          validationCase('Invalid loan id', [
            { location: 'params', field: 'id', message: 'id must be a valid GUID' },
          ]),
          ...API_ERRORS,
        ],
      }),
    },
    '/{id}/renew': {
      post: operation({
        summary: 'Renew a loan',
        description:
          "The borrower renews their own loan; an admin may renew anyone's. Moves `dueAt` " +
          `${LOAN_RULES.LOAN_PERIOD_DAYS} days forward (from the current due date, not from now) ` +
          `and adds one to \`renewalCount\`. At most ${LOAN_RULES.MAX_RENEWALS} renewals per ` +
          'loan, and only before the due date: an overdue book must be returned (and fined). ' +
          "Refused when the borrower's account is deactivated. Unpaid fines don't block a " +
          'renewal.',
        auth: DOCS_AUTH.BEARER,
        parameters: [LOAN_ID_PARAM],
        responses: {
          [HTTP_STATUS.OK]: successResponse({
            description: 'The renewed loan, with its book (here renewed once).',
            message: BORROW_MESSAGES.RENEWED,
            dataSchema: schemaRef('Loan'),
            data: RENEWED_LOAN_EXAMPLE,
          }),
        },
        errors: [
          ...VERIFIED_TOKEN_ERRORS,
          errorCase(
            HTTP_STATUS.UNAUTHORIZED,
            ERROR_CODES.TOKEN_INVALID,
            AUTH_MESSAGES.TOKEN_INVALID,
            "The borrower's own account was deleted after the access token was issued",
          ),
          errorCase(
            HTTP_STATUS.FORBIDDEN,
            ERROR_CODES.FORBIDDEN,
            BORROW_MESSAGES.ACCOUNT_INACTIVE,
            "The borrower's account is deactivated (or, for an admin, deleted)",
          ),
          errorCase(
            HTTP_STATUS.NOT_FOUND,
            ERROR_CODES.NOT_FOUND,
            BORROW_MESSAGES.LOAN_NOT_FOUND,
            'No such loan, or (for a non-admin) it belongs to someone else',
          ),
          conflict(BORROW_MESSAGES.ALREADY_RETURNED, 'The loan was already closed'),
          conflict(BORROW_MESSAGES.LOAN_OVERDUE, 'The loan is past its due date'),
          conflict(
            BORROW_MESSAGES.RENEWAL_LIMIT_REACHED,
            `The loan was already renewed ${LOAN_RULES.MAX_RENEWALS} times`,
          ),
          validationCase('Invalid loan id', [
            { location: 'params', field: 'id', message: 'id must be a valid GUID' },
          ]),
          ...API_ERRORS,
        ],
      }),
    },
  },
});
