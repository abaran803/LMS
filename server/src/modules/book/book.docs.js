/**
 * OpenAPI docs of the `/books` routes (`book.routes.js`). Paths are relative to the module's
 * mount path; the `docs` module prefixes them. Keep this file in sync with the routes, the joi
 * schemas in `book.validation.js` and the errors thrown by `BookService`.
 */
import {
  ADMIN_TOKEN_ERRORS,
  API_ERRORS,
  BODY_ERRORS,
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
import { ERROR_CODES, HTTP_STATUS, PAGINATION, SORT_ORDER } from '#common/constants/index.js';

import {
  BOOK_DEFAULT_SORT_BY,
  BOOK_LIMITS,
  BOOK_MESSAGES,
  BOOK_SORTABLE_FIELDS,
  ISBN_PATTERN,
} from './book.constants.js';

// ---------------------------------------------------------------------------------------------
// Field schemas (request side)
// ---------------------------------------------------------------------------------------------

const requiredText = (maxLength, example) => ({
  type: 'string',
  minLength: 1,
  maxLength,
  description: 'Trimmed.',
  example,
});

/** Optional fields: `null` leaves one empty (JSON only), an empty string is rejected. */
const nullableText = (maxLength, example) => ({
  type: 'string',
  nullable: true,
  minLength: 1,
  maxLength,
  description: 'Trimmed; may be `null`.',
  example,
});

const BOOK_FIELD_DOCS = Object.freeze({
  title: requiredText(BOOK_LIMITS.TITLE_MAX, 'The Pragmatic Programmer'),
  author: requiredText(BOOK_LIMITS.AUTHOR_MAX, 'David Thomas, Andrew Hunt'),
  isbn: {
    type: 'string',
    nullable: true,
    description:
      'ISBN-10 or ISBN-13. Hyphens and spaces are removed and a trailing `x` uppercased before ' +
      'the check, so `978-0-13-595705-9` is stored as `9780135957059`. Unique among books that ' +
      'are not deleted. May be `null`.',
    example: '978-0-13-595705-9',
  },
  publisher: nullableText(BOOK_LIMITS.PUBLISHER_MAX, 'Addison-Wesley'),
  publishedYear: {
    type: 'integer',
    nullable: true,
    minimum: BOOK_LIMITS.PUBLISHED_YEAR_MIN,
    description: 'Not in the future (checked against the current year, UTC). May be `null`.',
    example: 2019,
  },
  genre: nullableText(BOOK_LIMITS.GENRE_MAX, 'Software Engineering'),
  description: nullableText(
    BOOK_LIMITS.DESCRIPTION_MAX,
    'A guide to pragmatic software development practices.',
  ),
});

// ---------------------------------------------------------------------------------------------
// Component schemas (response side)
// ---------------------------------------------------------------------------------------------

const nullableString = (example) => ({ type: 'string', nullable: true, example });

const BOOK_DOC_SCHEMAS = Object.freeze({
  Book: {
    type: 'object',
    description: 'One book. The library holds a single copy of each.',
    required: ['id', 'title', 'author', 'isAvailable', 'createdAt', 'updatedAt'],
    properties: {
      id: { type: 'string', format: 'uuid', example: '3f8a2c71-6b4e-4d19-a0c5-7e2b9d1f4a86' },
      title: { type: 'string', example: 'The Pragmatic Programmer' },
      author: { type: 'string', example: 'David Thomas, Andrew Hunt' },
      isbn: {
        ...nullableString('9780135957059'),
        pattern: ISBN_PATTERN.source,
        description: 'Without hyphens or spaces.',
      },
      publisher: nullableString('Addison-Wesley'),
      publishedYear: { type: 'integer', nullable: true, example: 2019 },
      genre: nullableString('Software Engineering'),
      description: nullableString('A guide to pragmatic software development practices.'),
      isAvailable: {
        type: 'boolean',
        description: '`false` while the book is lent out or reserved.',
        example: true,
      },
      createdAt: { type: 'string', format: 'date-time', example: '2026-12-08T10:00:00.000Z' },
      updatedAt: { type: 'string', format: 'date-time', example: '2026-12-08T10:00:00.000Z' },
    },
  },
});

// ---------------------------------------------------------------------------------------------
// Examples
// ---------------------------------------------------------------------------------------------

const BOOK_EXAMPLE = Object.freeze({
  id: '3f8a2c71-6b4e-4d19-a0c5-7e2b9d1f4a86',
  title: 'The Pragmatic Programmer',
  author: 'David Thomas, Andrew Hunt',
  isbn: '9780135957059',
  publisher: 'Addison-Wesley',
  publishedYear: 2019,
  genre: 'Software Engineering',
  description: 'A guide to pragmatic software development practices.',
  isAvailable: true,
  createdAt: '2026-12-08T10:00:00.000Z',
  updatedAt: '2026-12-08T10:00:00.000Z',
});

// ---------------------------------------------------------------------------------------------
// Shared errors and parameters
// ---------------------------------------------------------------------------------------------

const ERRORS = Object.freeze({
  NOT_FOUND: errorCase(
    HTTP_STATUS.NOT_FOUND,
    ERROR_CODES.NOT_FOUND,
    BOOK_MESSAGES.NOT_FOUND,
    'No such book, or it was deleted',
  ),
  INVALID_ID: validationCase('`id` is not a UUID', [
    { location: 'params', field: 'id', message: 'id must be a valid GUID' },
  ]),
  ISBN_TAKEN: errorCase(
    HTTP_STATUS.CONFLICT,
    ERROR_CODES.CONFLICT,
    BOOK_MESSAGES.ISBN_TAKEN,
    'Another book (not deleted) already has this ISBN',
  ),
  EMPTY_PATCH: validationCase('Empty body', [
    { location: 'body', field: '', message: 'value must have at least 1 key' },
  ]),
});

const ID_PARAM = pathParam(
  'id',
  { type: 'string', format: 'uuid', example: BOOK_EXAMPLE.id },
  'Book id.',
);

// ---------------------------------------------------------------------------------------------
// Request bodies
// ---------------------------------------------------------------------------------------------

const CREATE_BODY_SCHEMA = {
  type: 'object',
  required: ['title', 'author'],
  properties: BOOK_FIELD_DOCS,
};

const UPDATE_BODY_SCHEMA = {
  type: 'object',
  minProperties: 1,
  properties: BOOK_FIELD_DOCS,
};

// ---------------------------------------------------------------------------------------------
// Paths
// ---------------------------------------------------------------------------------------------

export default Object.freeze({
  tag: {
    name: 'Books',
    description: 'The book catalogue. Each book is a single copy. Managing it is admin only.',
  },
  schemas: BOOK_DOC_SCHEMAS,
  paths: {
    '/': {
      get: operation({
        summary: 'List books',
        description:
          'Any signed-in, verified user. Paginated, sortable, searchable. Deleted books are never ' +
          'listed.',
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
              enum: Object.keys(BOOK_SORTABLE_FIELDS),
              default: BOOK_DEFAULT_SORT_BY,
            },
            'Sort field (ties broken by id). Books without a `publishedYear` come last in both ' +
              'directions.',
          ),
          queryParam(
            'sortOrder',
            { type: 'string', enum: Object.values(SORT_ORDER), default: SORT_ORDER.DESC },
            'Sort direction.',
          ),
          queryParam(
            'search',
            { type: 'string', maxLength: BOOK_LIMITS.SEARCH_MAX },
            'Case-insensitive match on title or author, or part of the ISBN (hyphens and spaces ' +
              'in the term are ignored for the ISBN).',
          ),
          queryParam(
            'genre',
            { type: 'string', maxLength: BOOK_LIMITS.GENRE_MAX },
            'Only this genre (case-insensitive, whole value).',
          ),
          queryParam(
            'isAvailable',
            { type: 'boolean' },
            'Only books that can be borrowed now (`true`) or that are lent out or reserved.',
          ),
        ],
        responses: {
          [HTTP_STATUS.OK]: successResponse({
            description: 'One page of books, with pagination `meta`.',
            message: BOOK_MESSAGES.LISTED,
            dataSchema: { type: 'array', items: schemaRef('Book') },
            data: [BOOK_EXAMPLE],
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
          validationCase('Bad query values', [
            {
              location: 'query',
              field: 'limit',
              message: `limit must be less than or equal to ${PAGINATION.MAX_LIMIT}`,
            },
            {
              location: 'query',
              field: 'sortBy',
              message: `sortBy must be one of [${Object.keys(BOOK_SORTABLE_FIELDS).join(', ')}]`,
            },
          ]),
          ...API_ERRORS,
        ],
      }),
      post: operation({
        summary: 'Add a book (admin)',
        description:
          'Admin only. The book starts available; `isAvailable` cannot be sent (unknown fields ' +
          'are dropped), because only borrowing and reservations change it.',
        auth: DOCS_AUTH.BEARER,
        requestBody: requestBody({
          schema: CREATE_BODY_SCHEMA,
          example: {
            title: BOOK_EXAMPLE.title,
            author: BOOK_EXAMPLE.author,
            isbn: '978-0-13-595705-9',
            publisher: BOOK_EXAMPLE.publisher,
            publishedYear: BOOK_EXAMPLE.publishedYear,
            genre: BOOK_EXAMPLE.genre,
            description: BOOK_EXAMPLE.description,
          },
        }),
        responses: {
          [HTTP_STATUS.CREATED]: successResponse({
            description: 'The created book.',
            message: BOOK_MESSAGES.CREATED,
            dataSchema: schemaRef('Book'),
            data: BOOK_EXAMPLE,
          }),
        },
        errors: [
          ...BODY_ERRORS,
          ...ADMIN_TOKEN_ERRORS,
          ERRORS.ISBN_TAKEN,
          validationCase('Missing or invalid fields', [
            { location: 'body', field: 'title', message: 'title is required' },
            { location: 'body', field: 'author', message: 'author is not allowed to be empty' },
            {
              location: 'body',
              field: 'isbn',
              message: 'isbn must be a 10 or 13 digit ISBN (an ISBN-10 may end in X)',
            },
            {
              location: 'body',
              field: 'publishedYear',
              message: 'publishedYear must not be in the future',
            },
          ]),
          ...API_ERRORS,
        ],
      }),
    },
    '/{id}': {
      get: operation({
        summary: 'Get a book',
        description: 'Any signed-in, verified user. A deleted book is not found.',
        auth: DOCS_AUTH.BEARER,
        parameters: [ID_PARAM],
        responses: {
          [HTTP_STATUS.OK]: successResponse({
            description: 'The book.',
            message: BOOK_MESSAGES.FETCHED,
            dataSchema: schemaRef('Book'),
            data: BOOK_EXAMPLE,
          }),
        },
        errors: [...VERIFIED_TOKEN_ERRORS, ERRORS.NOT_FOUND, ERRORS.INVALID_ID, ...API_ERRORS],
      }),
      patch: operation({
        summary: 'Update a book (admin)',
        description:
          'Admin only. Send at least one field; the others keep their values. `title` and ' +
          '`author` cannot be cleared; the optional fields are cleared with `null`. ' +
          '`isAvailable` cannot be sent (unknown fields are dropped), because only borrowing and ' +
          'reservations change it. A deleted book is not found.',
        auth: DOCS_AUTH.BEARER,
        parameters: [ID_PARAM],
        requestBody: requestBody({
          schema: UPDATE_BODY_SCHEMA,
          example: { publisher: 'Pearson', genre: 'Programming' },
        }),
        responses: {
          [HTTP_STATUS.OK]: successResponse({
            description: 'The updated book.',
            message: BOOK_MESSAGES.UPDATED,
            dataSchema: schemaRef('Book'),
            data: {
              ...BOOK_EXAMPLE,
              publisher: 'Pearson',
              genre: 'Programming',
              updatedAt: '2026-12-09T10:00:00.000Z',
            },
          }),
        },
        errors: [
          ...BODY_ERRORS,
          ...ADMIN_TOKEN_ERRORS,
          ERRORS.NOT_FOUND,
          ERRORS.ISBN_TAKEN,
          ERRORS.INVALID_ID,
          validationCase('Invalid fields', [
            { location: 'body', field: 'title', message: 'title is not allowed to be empty' },
            { location: 'body', field: 'author', message: 'author must be a string' },
            {
              location: 'body',
              field: 'isbn',
              message: 'isbn must be a 10 or 13 digit ISBN (an ISBN-10 may end in X)',
            },
          ]),
          ERRORS.EMPTY_PATCH,
          ...API_ERRORS,
        ],
      }),
      delete: operation({
        summary: 'Delete a book (admin)',
        description:
          'Admin only. Soft delete: the book disappears from every read, and its ISBN can be ' +
          'used by a new book. A book that is lent out or reserved cannot be deleted until it is ' +
          'back.',
        auth: DOCS_AUTH.BEARER,
        parameters: [ID_PARAM],
        responses: {
          [HTTP_STATUS.NO_CONTENT]: noContentResponse('Deleted. No body.'),
        },
        errors: [
          ...ADMIN_TOKEN_ERRORS,
          ERRORS.NOT_FOUND,
          errorCase(
            HTTP_STATUS.CONFLICT,
            ERROR_CODES.CONFLICT,
            BOOK_MESSAGES.NOT_AVAILABLE_FOR_DELETE,
            'The book is lent out or reserved (`isAvailable` is `false`)',
          ),
          ERRORS.INVALID_ID,
          ...API_ERRORS,
        ],
      }),
    },
  },
});
