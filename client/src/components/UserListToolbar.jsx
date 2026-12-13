import { ACCOUNT_TYPES } from '@constants/accountType.js';
import { USER_LIMITS } from '@constants/user.js';
import SearchInput from '@core/SearchInput.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@core/ui/select.jsx';

// Radix Select items can't have an empty value, so "no filter" is `all`.
const ALL = 'all';
const STATUS = Object.freeze({ ACTIVE: 'active', INACTIVE: 'inactive' });

const toStatus = (isActive) =>
  isActive === undefined ? ALL : isActive ? STATUS.ACTIVE : STATUS.INACTIVE;
const fromStatus = (status) => (status === ALL ? undefined : status === STATUS.ACTIVE);

/**
 * Search box and filters of the admin user list. The search runs 300 ms after typing stops
 * (`SearchInput`); the filters apply at once. `params` and `setParams` come from `useUserListParams`.
 */
const UserListToolbar = ({ params, setParams }) => {
  const { search, accountType, isActive } = params;

  return (
    <div className="flex flex-wrap gap-2.5">
      <SearchInput
        aria-label="Search users"
        placeholder="Search by name or email"
        maxLength={USER_LIMITS.SEARCH_MAX}
        value={search}
        onSearch={(text) => setParams({ search: text }, { replace: true })}
        className="flex-1 basis-72"
      />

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
