import { ACCOUNT_TYPES } from '@constants/accountType.js';
import { Badge } from '@core/ui/badge.jsx';
import { cn } from '@utils/cn.js';

// How a user's account type, email verification and status are shown, shared by the admin
// user list and the user's page.

/** `Admin` (info) or `Member` (neutral) badge. */
export const AccountTypeBadge = ({ accountType }) =>
  accountType === ACCOUNT_TYPES.ADMIN ? (
    <Badge className="bg-info-soft font-semibold text-info">Admin</Badge>
  ) : (
    <Badge variant="secondary" className="font-semibold text-muted-foreground">
      Member
    </Badge>
  );

/** `Verified` (primary) or `Not verified` (warning). */
export const EmailVerificationStatus = ({ emailVerifiedAt }) =>
  emailVerifiedAt ? (
    <span className="font-medium text-primary">Verified</span>
  ) : (
    <span className="font-medium text-warning">Not verified</span>
  );

/** `Active` with a primary dot, or a muted `Deactivated`. */
export const ActiveStatus = ({ isActive }) => (
  <span className={cn('inline-flex items-center gap-1.5', !isActive && 'text-muted-foreground')}>
    <span
      aria-hidden="true"
      className={cn('size-2 rounded-full', isActive ? 'bg-primary' : 'bg-muted-foreground')}
    />
    {isActive ? 'Active' : 'Deactivated'}
  </span>
);
