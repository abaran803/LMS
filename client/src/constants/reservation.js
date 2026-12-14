// Mirrors the server's `RESERVATION_RULES` (server/src/modules/reservation/reservation.constants.js):
// change both together. The server enforces them; the client only shows them.

export const RESERVATION_RULES = Object.freeze({
  /** Days the reserver has to collect (borrow) the book before the reservation expires. */
  HOLD_PERIOD_DAYS: 30,
});
