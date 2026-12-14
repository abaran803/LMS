/**
 * The API shape of a reservation (a row selected with `RESERVATION_PUBLIC_SELECT`): `reservedAt`
 * is sent as `dateReserved` and the reserver (`user`) as `reservedBy`.
 * @param {Record<string, any>} row
 * @returns {object}
 */
export const toReservationResponse = ({
  id,
  status,
  reservedAt,
  expiresAt,
  closedAt,
  createdAt,
  updatedAt,
  book,
  user,
}) => ({
  id,
  status,
  dateReserved: reservedAt,
  expiresAt,
  closedAt,
  createdAt,
  updatedAt,
  book,
  reservedBy: user,
});
