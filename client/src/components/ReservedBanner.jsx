import { formatDate } from '@utils/date.js';

/**
 * The book page's "Reserved for you. Collect it by …" banner, as in the prototype, for
 * `reservation`. The prototype's "See reservations" link waits until there is a reservations list.
 */
const ReservedBanner = ({ reservation }) => (
  <div role="status" className="rounded-lg bg-info-soft px-4 py-3 text-info">
    <strong className="font-semibold">
      Reserved for you. Collect it by {formatDate(reservation.expiresAt)}.
    </strong>
  </div>
);

export default ReservedBanner;
