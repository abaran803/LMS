// Mirrors the server's `BOOK_LIMITS` and ISBN patterns (server/src/modules/book/book.constants.js):
// change both together. The form schemas in `@schemas/bookSchemas.js` use them.

export const BOOK_LIMITS = Object.freeze({
  TITLE_MAX: 255,
  AUTHOR_MAX: 255,
  PUBLISHER_MAX: 255,
  GENRE_MAX: 100,
  DESCRIPTION_MAX: 2000,
  /** Older years are almost certainly typos. The latest allowed year is the current one. */
  PUBLISHED_YEAR_MIN: 1000,
});

/** ISBN-10 (9 digits plus a digit or `X`) or ISBN-13, after the separators are stripped. */
export const ISBN_PATTERN = /^(?:\d{9}[\dX]|\d{13})$/;
/** Separators allowed inside a typed ISBN; removed before validating and sending. */
export const ISBN_SEPARATORS = /[\s-]/g;
