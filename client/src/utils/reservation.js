import { toDate } from '@utils/date.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Days left at `now` to collect (borrow) a reserved book before `expiresAt`, a part of a day
 * counted as a day (`1` on the last day), `0` once it has passed.
 */
export const getReservationDaysLeft = (reservation, now = Date.now()) =>
  Math.max(0, Math.ceil((toDate(reservation.expiresAt).getTime() - now) / DAY_MS));
