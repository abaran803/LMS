import { useEffect, useRef, useState } from 'react';
import { SearchIcon } from 'lucide-react';

import { ACCOUNT_TYPES } from '@constants/accountType.js';
import { USER_LIMITS } from '@constants/user.js';
import { Input } from '@core/ui/input.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@core/ui/select.jsx';
import { useDebouncedValue } from '@hooks/useDebouncedValue.js';

// Radix Select items can't have an empty value, so "no filter" is `all`.
const ALL = 'all';
const STATUS = Object.freeze({ ACTIVE: 'active', INACTIVE: 'inactive' });

const toStatus = (isActive) =>
  isActive === undefined ? ALL : isActive ? STATUS.ACTIVE : STATUS.INACTIVE;
const fromStatus = (status) => (status === ALL ? undefined : status === STATUS.ACTIVE);

/**
 * Search box and filters of the admin user list. The search runs 300 ms after typing stops;
 * the filters apply at once. `params` and `setParams` come from `useUserListParams`.
 */
const UserListToolbar = ({ params, setParams }) => {
  const { search, accountType, isActive } = params;
  const [input, setInput] = useState(search);

  // Follow the URL when it changes from outside the box (back button, "Clear filters").
  const [syncedSearch, setSyncedSearch] = useState(search);
  if (search !== syncedSearch) {
    setSyncedSearch(search);
    setInput(search);
  }

  // Write the debounced text to the URL only when it changes, so a URL change from outside isn't
  // overwritten by the stale debounced value.
  const debounced = useDebouncedValue(input.trim());
  const lastDebounced = useRef(debounced);
  useEffect(() => {
    if (debounced === lastDebounced.current) return;
    lastDebounced.current = debounced;
    if (debounced !== search) setParams({ search: debounced }, { replace: true });
  }, [debounced, search, setParams]);

  return (
    <div className="flex flex-wrap gap-2.5">
      <div className="relative min-w-0 flex-1 basis-72">
        <SearchIcon
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          aria-label="Search users"
          placeholder="Search by name or email"
          maxLength={USER_LIMITS.SEARCH_MAX}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          className="pl-8"
        />
      </div>

      <Select
        value={accountType ?? ALL}
        onValueChange={(value) => setParams({ accountType: value === ALL ? undefined : value })}
      >
        <SelectTrigger aria-label="Account type" className="min-w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All account types</SelectItem>
          <SelectItem value={ACCOUNT_TYPES.USER}>Members</SelectItem>
          <SelectItem value={ACCOUNT_TYPES.ADMIN}>Admins</SelectItem>
        </SelectContent>
      </Select>

      <Select
        value={toStatus(isActive)}
        onValueChange={(value) => setParams({ isActive: fromStatus(value) })}
      >
        <SelectTrigger aria-label="Status" className="min-w-36">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Any status</SelectItem>
          <SelectItem value={STATUS.ACTIVE}>Active</SelectItem>
          <SelectItem value={STATUS.INACTIVE}>Deactivated</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
};

export default UserListToolbar;
