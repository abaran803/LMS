import {
  AccountTypeBadge,
  ActiveStatus,
  EmailVerificationStatus,
} from '@components/UserStatus.jsx';
import { Skeleton } from '@core/ui/skeleton.jsx';
import { formatDate, formatDateTime, formatRelative } from '@utils/date.js';
import { getInitials } from '@utils/user.js';

const CARD_CLASS = 'rounded-xl border bg-card p-6 text-card-foreground shadow-xs';

// Shown for an optional field the user left empty.
const NotSet = () => <span className="text-muted-foreground">Not set</span>;

// A date with its relative form (`3 Mar 2026 · 2 days ago`), the full date-time on hover.
const DateValue = ({ value }) => (
  <time dateTime={value} title={formatDateTime(value)}>
    {formatDate(value)}
    <span className="text-muted-foreground"> · {formatRelative(value)}</span>
  </time>
);

// One card of label / value rows.
const DetailsCard = ({ title, rows }) => (
  <section className={CARD_CLASS}>
    <h2 className="mb-4 text-base font-semibold">{title}</h2>
    <dl className="grid gap-x-4 gap-y-3 sm:grid-cols-[9rem_minmax(0,1fr)]">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="break-words">{value ?? <NotSet />}</dd>
        </div>
      ))}
    </dl>
  </section>
);

/**
 * One user's details for admins: a header card (initials, name, email, account type,
 * verification and status, then `actions` such as the Edit button), then "Contact & address"
 * and "Account" cards side by side.
 */
const UserDetails = ({ user, actions }) => {
  const phone = user.phoneNumber ? `${user.countryCode} ${user.phoneNumber}` : null;

  return (
    <div className="space-y-5">
      <section className={`${CARD_CLASS} flex flex-wrap items-center gap-4`}>
        <span
          aria-hidden="true"
          className="flex size-14 shrink-0 items-center justify-center rounded-full bg-info-soft text-xl font-bold text-info"
        >
          {getInitials(user.name)}
        </span>
        <div className="min-w-0 flex-1 basis-60 space-y-1">
          <h1 className="text-2xl font-semibold break-words">{user.name}</h1>
          <p className="break-all text-muted-foreground">{user.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <AccountTypeBadge accountType={user.accountType} />
          <EmailVerificationStatus emailVerifiedAt={user.emailVerifiedAt} />
          <ActiveStatus isActive={user.isActive} />
        </div>
        {actions}
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <DetailsCard
          title="Contact & address"
          rows={[
            ['Phone', phone],
            ['Address', user.address],
            ['City', user.city],
            ['State', user.state],
            ['Country', user.country],
            ['Postal code', user.postalCode],
          ]}
        />
        <DetailsCard
          title="Account"
          rows={[
            [
              'Email verified',
              user.emailVerifiedAt ? (
                <DateValue value={user.emailVerifiedAt} />
              ) : (
                <span className="text-warning">Not yet</span>
              ),
            ],
            [
              'Last sign-in',
              user.lastLoginAt ? (
                <DateValue value={user.lastLoginAt} />
              ) : (
                <span className="text-muted-foreground">Never</span>
              ),
            ],
            ['Joined', <DateValue key="joined" value={user.createdAt} />],
            ['Last updated', <DateValue key="updated" value={user.updatedAt} />],
            [
              'User ID',
              <code key="id" className="font-mono text-xs">
                {user.id}
              </code>,
            ],
          ]}
        />
      </div>
    </div>
  );
};

/** The same shape as `UserDetails`, while the user loads. */
export const UserDetailsSkeleton = () => (
  <div aria-busy="true" className="space-y-5">
    <section className={`${CARD_CLASS} flex items-center gap-4`}>
      <Skeleton className="size-14 rounded-full" />
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-60" />
      </div>
    </section>
    <div className="grid items-start gap-5 lg:grid-cols-2">
      {[6, 5].map((rows, card) => (
        <section key={card} className={`${CARD_CLASS} space-y-4`}>
          <Skeleton className="h-5 w-36" />
          {Array.from({ length: rows }, (_, row) => (
            <Skeleton key={row} className="h-4 w-full" />
          ))}
        </section>
      ))}
    </div>
  </div>
);

export default UserDetails;
