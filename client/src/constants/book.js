// Mirrors the server's `BOOK_LIMITS` and ISBN patterns (server/src/modules/book/book.constants.js):
// change both together. The form and list schemas in `@schemas/bookSchemas.js` use them.

export const BOOK_LIMITS = Object.freeze({
  TITLE_MAX: 255,
  AUTHOR_MAX: 255,
  PUBLISHER_MAX: 255,
  GENRE_MAX: 100,
  DESCRIPTION_MAX: 2000,
  /** Older years are almost certainly typos. The latest allowed year is the current one. */
  PUBLISHED_YEAR_MIN: 1000,
  SEARCH_MAX: 100,
});

/** ISBN-10 (9 digits plus a digit or `X`) or ISBN-13, after the separators are stripped. */
export const ISBN_PATTERN = /^(?:\d{9}[\dX]|\d{13})$/;
/** Separators allowed inside a typed ISBN; removed before validating and sending. */
export const ISBN_SEPARATORS = /[\s-]/g;

/** `?sortBy=` values the book list accepts (the server's `BOOK_SORTABLE_FIELDS` keys). */
export const BOOK_SORT_FIELDS = Object.freeze({
  CREATED_AT: 'createdAt',
  UPDATED_AT: 'updatedAt',
  TITLE: 'title',
  AUTHOR: 'author',
  PUBLISHED_YEAR: 'publishedYear',
});

export const BOOK_DEFAULT_SORT_BY = BOOK_SORT_FIELDS.CREATED_AT;

/**
 * The genres the catalogue's Genre filter offers. The server has no genre list and matches the
 * filter exactly (ignoring case), so a book whose genre isn't here is still listed, just not
 * reachable through the filter.
 */
export const BOOK_GENRES = Object.freeze([
  'Classic',
  'Fantasy',
  'History',
  'Literary fiction',
  'Psychology',
  'Science fiction',
  'Technology',
]);
