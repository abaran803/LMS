/** Prisma Client delegate name of `model Book`. */
export const BOOK_MODEL = 'book';

export const BOOK_PATH = '/books';

/**
 * Fields any API response may contain. `deletedAt` is left out because reads never return
 * deleted rows.
 */
export const BOOK_PUBLIC_SELECT = Object.freeze({
  id: true,
  title: true,
  author: true,
  isbn: true,
  publisher: true,
  publishedYear: true,
  genre: true,
  description: true,
  isAvailable: true,
  createdAt: true,
  updatedAt: true,
});

/** Field limits, shared by the joi schemas and the docs. They match the columns in schema.prisma. */
export const BOOK_LIMITS = Object.freeze({
  TITLE_MAX: 255,
  AUTHOR_MAX: 255,
  PUBLISHER_MAX: 255,
  GENRE_MAX: 100,
  DESCRIPTION_MAX: 2000,
  /** Older years are almost certainly typos; the column is a SMALLINT. */
  PUBLISHED_YEAR_MIN: 1000,
});

/**
 * ISBN-10 (9 digits plus a digit or `X`) or ISBN-13, after hyphens and spaces are stripped. The
 * same rule is a DB CHECK (`books_isbn_format_check`): change both together.
 */
export const ISBN_PATTERN = /^(?:\d{9}[\dX]|\d{13})$/;
/** Separators a client may type inside an ISBN; removed before validation and storage. */
export const ISBN_SEPARATORS = /[\s-]/g;

export const BOOK_MESSAGES = Object.freeze({
  CREATED: 'Book created successfully',
  ISBN_TAKEN: 'A book with this ISBN already exists',
});
