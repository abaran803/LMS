import { LOAN_HISTORY_STATUSES } from '@constants/loan.js';
import { ToggleGroup, ToggleGroupItem } from '@core/ui/toggle-group.jsx';

// Radix ToggleGroup items can't have an empty value, so "no filter" is `all`.
const ALL = 'all';

const TOGGLE_ITEM_CLASS = 'px-3.5 data-[state=on]:bg-primary-soft data-[state=on]:text-primary';

/**
 * The borrowing history's All / On loan / Returned filter. `status` is one of
 * `LOAN_HISTORY_STATUSES`, or `undefined` for all; `onChange(status)` gets the same.
 */
const LoanHistoryFilter = ({ status, onChange }) => (
  <ToggleGroup
    type="single"
    variant="outline"
    spacing={0}
    aria-label="Filter history"
    value={status ?? ALL}
    // Clicking the pressed item sends '': keep the current choice.
    onValueChange={(value) => value && onChange(value === ALL ? undefined : value)}
  >
    <ToggleGroupItem value={ALL} className={TOGGLE_ITEM_CLASS}>
      All
    </ToggleGroupItem>
    <ToggleGroupItem value={LOAN_HISTORY_STATUSES.OPEN} className={TOGGLE_ITEM_CLASS}>
      On loan
    </ToggleGroupItem>
    <ToggleGroupItem value={LOAN_HISTORY_STATUSES.RETURNED} className={TOGGLE_ITEM_CLASS}>
      Returned
    </ToggleGroupItem>
  </ToggleGroup>
);

export default LoanHistoryFilter;
