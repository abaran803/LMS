import { Link } from 'react-router';

import { ROUTES } from '@constants/routes.js';
import { formatDate } from '@utils/date.js';

/** The book page's "Borrowed. It's due back on …" banner, as in the prototype, for `loan`. */
const BorrowedBanner = ({ loan }) => (
  <div
    role="status"
    className="flex flex-wrap items-center gap-3 rounded-lg bg-primary-soft px-4 py-3 text-primary"
  >
    <strong className="flex-[1_1_300px] font-semibold">
      Borrowed. It’s due back on {formatDate(loan.dueAt)}.
    </strong>
    <Link to={ROUTES.LOANS} className="font-semibold hover:underline">
      Go to my loans
    </Link>
  </div>
);

export default BorrowedBanner;
