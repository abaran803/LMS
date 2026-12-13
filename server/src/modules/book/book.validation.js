import Joi from 'joi';

import { PAGINATION, SORT_ORDER } from '#common/constants/index.js';

import {
  BOOK_DEFAULT_SORT_BY,
  BOOK_LIMITS,
  BOOK_SORTABLE_FIELDS,
  ISBN_PATTERN,
  ISBN_SEPARATORS,
} from './book.constants.js';

// ---------------------------------------------------------------------------------------------
// Field schemas
// ---------------------------------------------------------------------------------------------

const requiredText = (max) => Joi.string().trim().min(1).max(max);

/** Optional free-text field. `null` leaves it empty; an empty string is rejected. */
const optionalText = (max) => Joi.string().trim().min(1).max(max).allow(null);

/** Hyphens and spaces are stripped and a trailing `x` uppercased, so one ISBN has one form. */
const isbnField = Joi.string()
  .trim()
  .replace(ISBN_SEPARATORS, '')
  .uppercase()
  .pattern(ISBN_PATTERN)
  .allow(null)
  .messages({
    'string.pattern.base': '{#label} must be a 10 or 13 digit ISBN (an ISBN-10 may end in X)',
  });

/** Checked against the clock at request time, so the limit moves with the calendar. */
const publishedYearField = Joi.number()
  .integer()
  .min(BOOK_LIMITS.PUBLISHED_YEAR_MIN)
  .custom((value, helpers) =>
    value > new Date().getUTCFullYear() ? helpers.error('year.future') : value,
  )
  .allow(null)
  .messages({ 'year.future': '{#label} must not be in the future' });

// ---------------------------------------------------------------------------------------------
// Request schemas
// ---------------------------------------------------------------------------------------------

export const bookIdParams = Joi.object({
  id: Joi.string().uuid().required(),
});

/** `GET /books` (any verified user). */
export const listBooksQuery = Joi.object({
  page: Joi.number().integer().min(1).default(PAGINATION.DEFAULT_PAGE),
  limit: Joi.number().integer().min(1).max(PAGINATION.MAX_LIMIT).default(PAGINATION.DEFAULT_LIMIT),
  sortBy: Joi.string()
    .valid(...Object.keys(BOOK_SORTABLE_FIELDS))
    .default(BOOK_DEFAULT_SORT_BY),
  sortOrder: Joi.string()
    .valid(...Object.values(SORT_ORDER))
    .default(SORT_ORDER.DESC),
  search: Joi.string().trim().max(BOOK_LIMITS.SEARCH_MAX).empty(''),
  genre: Joi.string().trim().max(BOOK_LIMITS.GENRE_MAX).empty(''),
  isAvailable: Joi.boolean(),
});

/** Fields an admin may set on a book, all optional. Create and update share them. */
const bookFields = {
  title: requiredText(BOOK_LIMITS.TITLE_MAX),
  author: requiredText(BOOK_LIMITS.AUTHOR_MAX),
  isbn: isbnField,
  publisher: optionalText(BOOK_LIMITS.PUBLISHER_MAX),
  publishedYear: publishedYearField,
  genre: optionalText(BOOK_LIMITS.GENRE_MAX),
  description: optionalText(BOOK_LIMITS.DESCRIPTION_MAX),
};

/**
 * `POST /books` (admin). `isAvailable` is not accepted: a new book is always available, and only
 * the borrow and reservation flows change it.
 */
export const createBookBody = Joi.object({
  ...bookFields,
  title: bookFields.title.required(),
  author: bookFields.author.required(),
});

/**
 * `PATCH /books/:id` (admin). At least one field. `title` and `author` can be changed but not
 * cleared; `isAvailable` is not accepted, for the same reason as on create.
 */
export const updateBookBody = Joi.object(bookFields).min(1);
