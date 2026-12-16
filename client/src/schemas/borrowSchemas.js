import { z } from 'zod';

import { LOAN_HISTORY_STATUSES } from '@constants/loan.js';
import { PAGE_SIZE_OPTIONS, PAGINATION } from '@constants/pagination.js';

// Schemas for the borrow module (mirrors server/src/modules/borrow/borrow.validation.js).

/**
 * The borrowing history's URL query on `/history`: page, rows per page and the On loan / Returned
 * filter (`status`, left out for both). Every field `.catch`es to its default, so a bad value in
 * the address bar falls back instead of failing.
 */
export const loanHistoryParamsSchema = z.object({
  page: z.coerce.number().int().min(1).catch(PAGINATION.DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .refine((value) => PAGE_SIZE_OPTIONS.includes(value))
    .catch(PAGINATION.DEFAULT_LIMIT),
  status: z.enum(Object.values(LOAN_HISTORY_STATUSES)).optional().catch(undefined),
});
