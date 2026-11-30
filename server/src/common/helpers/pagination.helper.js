/**
 * Pure helpers for offset pagination (§10) and the list `meta` of the response envelope (§8.3).
 */
import { PAGINATION } from '#common/constants/index.js';

/**
 * @typedef {object} PaginationParams
 * @property {number} page 1-based page number.
 * @property {number} limit Page size, at most `PAGINATION.MAX_LIMIT`.
 * @property {number} offset Rows to skip (Prisma `skip`).
 */

/**
 * @typedef {object} PaginationMeta
 * @property {number} page
 * @property {number} limit
 * @property {number} total
 * @property {number} totalPages
 * @property {boolean} hasNextPage
 * @property {boolean} hasPrevPage
 */

/**
 * Turns `page`/`limit` (normally already validated by joi) into safe values plus the offset.
 * Missing or invalid values fall back to the defaults and `limit` is capped, so the helper is
 * safe even when called without validation.
 *
 * @param {{ page?: number, limit?: number }} [query]
 * @returns {PaginationParams}
 */
export function getPaginationParams({ page, limit } = {}) {
  const safePage = isPositiveInteger(page) ? page : PAGINATION.DEFAULT_PAGE;
  const safeLimit = isPositiveInteger(limit)
    ? Math.min(limit, PAGINATION.MAX_LIMIT)
    : PAGINATION.DEFAULT_LIMIT;

  return { page: safePage, limit: safeLimit, offset: (safePage - 1) * safeLimit };
}

/**
 * Builds the `meta` object for a paginated list response (§8.3).
 *
 * @param {{ page: number, limit: number, total: number }} params
 * @returns {PaginationMeta}
 */
export function buildPaginationMeta({ page, limit, total }) {
  const totalPages = Math.ceil(total / limit);

  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

/**
 * @param {unknown} value
 * @returns {value is number}
 */
function isPositiveInteger(value) {
  return Number.isInteger(value) && /** @type {number} */ (value) > 0;
}
