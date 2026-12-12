// Mirrors the server's `PAGINATION` and `SORT_ORDER`
// (server/src/common/constants/pagination.constants.js): change both together.
export const PAGINATION = Object.freeze({
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
});

export const SORT_ORDER = Object.freeze({
  ASC: 'asc',
  DESC: 'desc',
});

/** The rows-per-page choices a paginated table offers. Each is at most `PAGINATION.MAX_LIMIT`. */
export const PAGE_SIZE_OPTIONS = Object.freeze([10, 20, 50]);
