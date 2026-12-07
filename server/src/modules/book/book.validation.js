import Joi from 'joi';

import { BOOK_LIMITS, ISBN_PATTERN, ISBN_SEPARATORS } from './book.constants.js';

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

/**
 * `POST /books` (admin). `isAvailable` is not accepted: a new book is always available, and only
 * the borrow and reservation flows change it.
 */
export const createBookBody = Joi.object({
  title: requiredText(BOOK_LIMITS.TITLE_MAX).required(),
  author: requiredText(BOOK_LIMITS.AUTHOR_MAX).required(),
  isbn: isbnField,
  publisher: optionalText(BOOK_LIMITS.PUBLISHER_MAX),
  publishedYear: publishedYearField,
  genre: optionalText(BOOK_LIMITS.GENRE_MAX),
  description: optionalText(BOOK_LIMITS.DESCRIPTION_MAX),
});
