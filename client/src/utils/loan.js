import { LOAN_RULES } from '@constants/loan.js';
import { toDate } from '@utils/date.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Where an open loan stands at `now`: `{ isOverdue, daysLeft, daysOverdue, fineSoFar }`.
 * `daysLeft` counts a part of a day as a day (`1` on the due day). `fineSoFar` is what returning
 * it now would cost, worked out like the server's `calculateFine`: `LOAN_RULES.FINE_PER_DAY` for
 * every day, or part of a day, past `dueAt`. The server's fine is the one that counts.
 */
export const getLoanStatus = (loan, now = Date.now()) => {
  const diff = toDate(loan.dueAt).getTime() - now;
  const isOverdue = diff <= 0;
  const daysOverdue = isOverdue ? Math.max(1, Math.ceil(-diff / DAY_MS)) : 0;

  return {
    isOverdue,
    daysLeft: isOverdue ? 0 : Math.ceil(diff / DAY_MS),
    daysOverdue,
    fineSoFar: daysOverdue * LOAN_RULES.FINE_PER_DAY,
  };
};

/** `1 day` / `3 days`. */
export const pluralizeDays = (count) => `${count} ${count === 1 ? 'day' : 'days'}`;

/**
 * Days, counting a part of a day as a day, that a book was (or, without `endAt`, has been so far)
 * kept past `dueAt`. `0` when it wasn't late.
 */
export const getDaysLate = (dueAt, endAt = Date.now()) => {
  const diff = toDate(endAt).getTime() - toDate(dueAt).getTime();
  return diff > 0 ? Math.ceil(diff / DAY_MS) : 0;
};

const rupeeFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });

/** `Rs 160` / `Rs 1,250.50` from a number or the API's decimal string. */
export const formatRupees = (amount) => `Rs ${rupeeFormat.format(Number(amount))}`;
