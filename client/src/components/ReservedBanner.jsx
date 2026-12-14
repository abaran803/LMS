import { Link } from 'react-router';

import { ROUTES } from '@constants/routes.js';
import { formatDate } from '@utils/date.js';

/**
 * The book page's "Reserved for you. Collect it by …" banner, as in the prototype, for
 * `reservation`, with a "See reservations" link to "My loans", where it can be cancelled.
 */
const ReservedBanner = ({ reservation }) => (
  <div
    role="status"
    className="flex flex-wrap items-center gap-3 rounded-lg bg-info-soft px-4 py-3 text-info"
  >
    <strong className="flex-[1_1_300px] font-semibold">
      Reserved for you. Collect it by {formatDate(reservation.expiresAt)}.
    </strong>
    <Link to={ROUTES.LOANS} className="font-semibold hover:underline">
      See reservations
    </Link>
  </div>
);

export default ReservedBanner;
