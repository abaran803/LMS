import { describe, expect, it } from 'vitest';

import { PAGINATION } from '#common/constants/index.js';
import { buildPaginationMeta, getPaginationParams } from '#common/helpers/pagination.helper.js';

describe('getPaginationParams', () => {
  it('computes the offset from page and limit', () => {
    expect(getPaginationParams({ page: 3, limit: 10 })).toEqual({ page: 3, limit: 10, offset: 20 });
  });

  it('falls back to the defaults when called without arguments', () => {
    expect(getPaginationParams()).toEqual({
      page: PAGINATION.DEFAULT_PAGE,
      limit: PAGINATION.DEFAULT_LIMIT,
      offset: 0,
    });
  });

  it('caps limit at MAX_LIMIT', () => {
    expect(getPaginationParams({ limit: PAGINATION.MAX_LIMIT + 1 }).limit).toBe(
      PAGINATION.MAX_LIMIT,
    );
  });

  it.each([0, -1, 1.5, '2', Number.NaN, null])('falls back to the defaults for %s', (value) => {
    expect(getPaginationParams({ page: value, limit: value })).toEqual({
      page: PAGINATION.DEFAULT_PAGE,
      limit: PAGINATION.DEFAULT_LIMIT,
      offset: 0,
    });
  });
});

describe('buildPaginationMeta', () => {
  it('builds the meta for a middle page', () => {
    expect(buildPaginationMeta({ page: 2, limit: 10, total: 25 })).toEqual({
      page: 2,
      limit: 10,
      total: 25,
      totalPages: 3,
      hasNextPage: true,
      hasPrevPage: true,
    });
  });

  it('has no next page on the last page', () => {
    const meta = buildPaginationMeta({ page: 3, limit: 10, total: 25 });
    expect(meta.hasNextPage).toBe(false);
    expect(meta.hasPrevPage).toBe(true);
  });

  it('has no previous page on the first page', () => {
    expect(buildPaginationMeta({ page: 1, limit: 10, total: 25 }).hasPrevPage).toBe(false);
  });

  it('reports zero pages for an empty list', () => {
    expect(buildPaginationMeta({ page: 1, limit: 10, total: 0 })).toMatchObject({
      totalPages: 0,
      hasNextPage: false,
      hasPrevPage: false,
    });
  });
});
