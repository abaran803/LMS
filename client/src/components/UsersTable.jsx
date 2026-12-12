import { generatePath, Link } from 'react-router';

import { ACCOUNT_TYPES } from '@constants/accountType.js';
import { SORT_ORDER } from '@constants/pagination.js';
import { ROUTES } from '@constants/routes.js';
import { USER_SORT_FIELDS } from '@constants/user.js';
import SortableTableHead from '@core/SortableTableHead.jsx';
import { Badge } from '@core/ui/badge.jsx';
import { Skeleton } from '@core/ui/skeleton.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@core/ui/table.jsx';
import { cn } from '@utils/cn.js';
import { formatDate, formatDateTime, formatRelative } from '@utils/date.js';
import { getInitials } from '@utils/user.js';

const HEAD_CLASS = 'h-11 px-4 text-xs font-semibold tracking-wider text-muted-foreground uppercase';
const CELL_CLASS = 'px-4 py-2.5';

/** A column sorted for the first time goes A→Z for text, newest first for dates. */
const firstOrder = (field) => (field === USER_SORT_FIELDS.NAME ? SORT_ORDER.ASC : SORT_ORDER.DESC);

const UserRow = ({ user }) => (
  <TableRow>
    <TableCell className={CELL_CLASS}>
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className="flex size-8.5 flex-none items-center justify-center rounded-full bg-secondary text-xs font-bold"
        >
          {getInitials(user.name)}
        </span>
        <span className="min-w-0">
          <Link
            to={generatePath(ROUTES.ADMIN_USER, { userId: user.id })}
            className="block font-semibold hover:underline"
          >
            {user.name}
          </Link>
          <span className="block text-muted-foreground">{user.email}</span>
        </span>
      </div>
    </TableCell>
    <TableCell className={CELL_CLASS}>
      {user.accountType === ACCOUNT_TYPES.ADMIN ? (
        <Badge className="bg-info-soft font-semibold text-info">Admin</Badge>
      ) : (
        <Badge variant="secondary" className="font-semibold text-muted-foreground">
          Member
        </Badge>
      )}
    </TableCell>
    <TableCell className={CELL_CLASS}>
      {user.emailVerifiedAt ? (
        <span className="font-medium text-primary">Verified</span>
      ) : (
        <span className="font-medium text-warning">Not verified</span>
      )}
    </TableCell>
    <TableCell className={CELL_CLASS}>
      <span
        className={cn(
          'inline-flex items-center gap-1.5',
          !user.isActive && 'text-muted-foreground',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'size-2 rounded-full',
            user.isActive ? 'bg-primary' : 'bg-muted-foreground',
          )}
        />
        {user.isActive ? 'Active' : 'Deactivated'}
      </span>
    </TableCell>
    <TableCell className={cn(CELL_CLASS, 'text-muted-foreground')}>
      {user.lastLoginAt ? (
        <time dateTime={user.lastLoginAt} title={formatDateTime(user.lastLoginAt)}>
          {formatRelative(user.lastLoginAt)}
        </time>
      ) : (
        'Never'
      )}
    </TableCell>
    <TableCell className={cn(CELL_CLASS, 'text-muted-foreground')}>
      <time dateTime={user.createdAt}>{formatDate(user.createdAt)}</time>
    </TableCell>
  </TableRow>
);

const SkeletonRow = () => (
  <TableRow>
    <TableCell className={CELL_CLASS}>
      <div className="flex items-center gap-2.5">
        <Skeleton className="size-8.5 rounded-full" />
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3.5 w-44" />
        </div>
      </div>
    </TableCell>
    {[16, 20, 20, 24, 24].map((width, index) => (
      <TableCell key={index} className={CELL_CLASS}>
        <Skeleton className="h-4" style={{ width: `${width * 4}px` }} />
      </TableCell>
    ))}
  </TableRow>
);

/**
 * The admin user list's table: user (initials, name linking to the user's page, email), account
 * type, email verification, status, last sign-in and join date. Name, last sign-in and joined
 * sort the list. `users` undefined shows `skeletonRows` skeleton rows; `isStale` dims the rows
 * while the next page loads.
 */
const UsersTable = ({ users, sortBy, sortOrder, onSort, isStale = false, skeletonRows = 10 }) => {
  const sortProps = (field) => ({
    active: sortBy === field,
    order: sortOrder,
    className: HEAD_CLASS,
    onSort: () =>
      onSort(
        field,
        sortBy === field
          ? sortOrder === SORT_ORDER.ASC
            ? SORT_ORDER.DESC
            : SORT_ORDER.ASC
          : firstOrder(field),
      ),
  });

  return (
    <div
      aria-busy={isStale || !users}
      className={cn(
        'rounded-xl border bg-card shadow-xs transition-opacity',
        isStale && 'opacity-60',
      )}
    >
      <Table className="min-w-215">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <SortableTableHead {...sortProps(USER_SORT_FIELDS.NAME)}>User</SortableTableHead>
            <TableHead className={HEAD_CLASS}>Type</TableHead>
            <TableHead className={HEAD_CLASS}>Email</TableHead>
            <TableHead className={HEAD_CLASS}>Status</TableHead>
            <SortableTableHead {...sortProps(USER_SORT_FIELDS.LAST_LOGIN_AT)}>
              Last sign-in
            </SortableTableHead>
            <SortableTableHead {...sortProps(USER_SORT_FIELDS.CREATED_AT)}>
              Joined
            </SortableTableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users
            ? users.map((user) => <UserRow key={user.id} user={user} />)
            : Array.from({ length: skeletonRows }, (_, index) => <SkeletonRow key={index} />)}
        </TableBody>
      </Table>
    </div>
  );
};

export default UsersTable;
