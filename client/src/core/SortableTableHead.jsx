import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from 'lucide-react';

import { SORT_ORDER } from '@constants/pagination.js';
import { TableHead } from '@core/ui/table.jsx';
import { cn } from '@utils/cn.js';

/**
 * A table header cell that sorts by its column when clicked. `active` marks the column the table
 * is sorted by, in `order`; the arrow shows it, and `aria-sort` tells screen readers.
 */
const SortableTableHead = ({ children, active, order, onSort, className }) => {
  const isAsc = order === SORT_ORDER.ASC;
  const Icon = !active ? ArrowUpDownIcon : isAsc ? ArrowUpIcon : ArrowDownIcon;

  return (
    <TableHead
      aria-sort={active ? (isAsc ? 'ascending' : 'descending') : undefined}
      className={className}
    >
      <button
        type="button"
        onClick={onSort}
        className={cn(
          '-mx-1 inline-flex items-center gap-1.5 rounded-sm px-1 py-0.5 uppercase outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50',
          active && 'text-foreground',
        )}
      >
        {children}
        <Icon aria-hidden="true" className={cn('size-3.5', !active && 'opacity-50')} />
      </button>
    </TableHead>
  );
};

export default SortableTableHead;
