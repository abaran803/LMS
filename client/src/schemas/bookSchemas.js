import { z } from 'zod';

import { BOOK_LIMITS, ISBN_PATTERN, ISBN_SEPARATORS } from '@constants/book.js';

// Field schemas mirroring the server's joi rules (server/src/modules/book/book.validation.js), so
// a form catches what the server would reject before sending it. The server still validates;
// what it rejects anyway is mapped back onto the fields with `applyServerErrors`.

// `abort: true` stops at an empty field, so it shows one error, not "required" and "too long".
const required = (message) => ({ error: message, abort: true });

// The server takes a non-empty string or `null` for an optional field, so an empty input is
// sent as `null`.
const emptyToNull = (value) => (value === '' ? null : value);

const requiredText = (max, message) =>
  z.string().trim().min(1, required(message)).max(max, `Use at most ${max} characters`);

const optionalText = (max) =>
  z.string().trim().max(max, `Use at most ${max} characters`).transform(emptyToNull);

/** Hyphens and spaces are stripped and a trailing `x` uppercased, as the server does. */
const isbnField = z
  .string()
  .transform((value) => value.replace(ISBN_SEPARATORS, '').toUpperCase())
  .refine(
    (value) => value === '' || ISBN_PATTERN.test(value),
    'Use a 10 or 13 digit ISBN (an ISBN-10 may end in X)',
  )
  .transform(emptyToNull);

/**
 * Typed as text so an empty input stays empty (`null` when sent). The latest allowed year is read
 * when the form validates, so the limit moves with the calendar, like on the server.
 */
const publishedYearField = z
  .string()
  .trim()
  .refine((value) => value === '' || /^\d+$/.test(value), 'Enter a year like 1999')
  .transform((value) => (value === '' ? null : Number(value)))
  .refine(
    (year) => year === null || year >= BOOK_LIMITS.PUBLISHED_YEAR_MIN,
    `Use a year from ${BOOK_LIMITS.PUBLISHED_YEAR_MIN} on`,
  )
  .refine(
    (year) => year === null || year <= new Date().getFullYear(),
    "The year can't be in the future",
  );

/** Every field an admin sets on a book. Create and update share them. */
export const bookFields = {
  title: requiredText(BOOK_LIMITS.TITLE_MAX, 'Enter a title'),
  author: requiredText(BOOK_LIMITS.AUTHOR_MAX, 'Enter an author'),
  isbn: isbnField,
  publishedYear: publishedYearField,
  publisher: optionalText(BOOK_LIMITS.PUBLISHER_MAX),
  genre: optionalText(BOOK_LIMITS.GENRE_MAX),
  description: optionalText(BOOK_LIMITS.DESCRIPTION_MAX),
};

/**
 * The admin "Add a book" form (`POST /books`). Availability isn't set here: a new book is always
 * available, and only borrowing and reservations change it.
 */
export const createBookSchema = z.object(bookFields);
