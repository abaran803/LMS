import Joi from 'joi';

import { PAGINATION, SORT_ORDER } from '#common/constants/index.js';

import {
  FINE_DEFAULT_SORT_BY,
  FINE_SORTABLE_FIELDS,
  FINE_STATUSES,
  LOAN_DEFAULT_SORT_BY,
  LOAN_HISTORY_STATUSES,
  LOAN_SORTABLE_FIELDS,
} from './borrow.constants.js';

/** `POST /loans`: the book to borrow. The borrower is always the signed-in user. */
export const borrowBookBody = Joi.object({
  bookId: Joi.string().uuid().required(),
});

/** `POST /loans/:id/return` and `POST /loans/:id/renew`. */
export const loanIdParams = Joi.object({
  id: Joi.string().uuid().required(),
});

/**
 * `GET /loans/history`. `userId` is someone else's history: admin only, checked in the service.
 * Without `status`, open and returned loans both.
 */
export const loanHistoryQuery = Joi.object({
  page: Joi.number().integer().min(1).default(PAGINATION.DEFAULT_PAGE),
  limit: Joi.number().integer().min(1).max(PAGINATION.MAX_LIMIT).default(PAGINATION.DEFAULT_LIMIT),
  sortBy: Joi.string()
    .valid(...Object.keys(LOAN_SORTABLE_FIELDS))
    .default(LOAN_DEFAULT_SORT_BY),
  sortOrder: Joi.string()
    .valid(...Object.values(SORT_ORDER))
    .default(SORT_ORDER.DESC),
  status: Joi.string().valid(...Object.values(LOAN_HISTORY_STATUSES)),
  userId: Joi.string().uuid(),
});

/**
 * `GET /loans/fines`. `userId` is someone else's fines: admin only, checked in the service.
 * Without `status`, paid and unpaid fines both.
 */
export const fineListQuery = Joi.object({
  page: Joi.number().integer().min(1).default(PAGINATION.DEFAULT_PAGE),
  limit: Joi.number().integer().min(1).max(PAGINATION.MAX_LIMIT).default(PAGINATION.DEFAULT_LIMIT),
  sortBy: Joi.string()
    .valid(...Object.keys(FINE_SORTABLE_FIELDS))
    .default(FINE_DEFAULT_SORT_BY),
  sortOrder: Joi.string()
    .valid(...Object.values(SORT_ORDER))
    .default(SORT_ORDER.DESC),
  status: Joi.string().valid(...Object.values(FINE_STATUSES)),
  userId: Joi.string().uuid(),
});
