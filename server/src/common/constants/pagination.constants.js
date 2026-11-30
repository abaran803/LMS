/**
 * List pagination and sorting defaults (§10). Validation schemas and the pagination helper both
 * read these, so the limits are defined once.
 */

/** Offset pagination: `?page=1&limit=20`, `limit` capped at `MAX_LIMIT`. */
export const PAGINATION = Object.freeze({
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
});

/** Allowed `?sortOrder=` values; they are also Prisma's `orderBy` directions. */
export const SORT_ORDER = Object.freeze({
  ASC: 'asc',
  DESC: 'desc',
});
