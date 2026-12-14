import { useQuery } from '@tanstack/react-query';

import { QUERY_KEYS } from '@constants/queryKeys.js';
import { listMyReservations } from '@services/reservationService.js';

/** The signed-in user's active reservations (`GET /reservations/me`), soonest to expire first. */
export const useMyReservations = () =>
  useQuery({
    queryKey: QUERY_KEYS.reservations.mine(),
    queryFn: listMyReservations,
  });
