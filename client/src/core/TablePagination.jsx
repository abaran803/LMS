import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';

import { PAGE_SIZE_OPTIONS } from '@constants/pagination.js';
import { Button } from '@core/ui/button.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@core/ui/select.jsx';
import { cn } from '@utils/cn.js';

/**
 * Footer of a paginated table: "Showing 21–40 of 132", a rows-per-page select
 * (`PAGE_SIZE_OPTIONS`) and Previous / Next buttons. `page` and `limit` are the ones asked for,
 * `total` and `totalPages` come from the response's `meta`.
 */
const TablePagination = ({
  page,
  limit,
  total,
  totalPages,
  onPageChange,
  onLimitChange,
  className,
}) => {
  const first = total === 0 ? 0 : (page - 1) * limit + 1;
  const last = Math.min(page * limit, total);

  return (
    <div className={cn('flex flex-wrap items-center gap-x-6 gap-y-3', className)}>
      <p className="mr-auto text-muted-foreground" aria-live="polite">
        {total === 0 ? 'No results' : `Showing ${first}–${last} of ${total}`}
      </p>

      <div className="flex items-center gap-2">
        <span id="rows-per-page" className="text-muted-foreground">
          Rows per page
        </span>
        <Select value={String(limit)} onValueChange={(value) => onLimitChange(Number(value))}>
          <SelectTrigger size="sm" aria-labelledby="rows-per-page">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PAGE_SIZE_OPTIONS.map((option) => (
              <SelectItem key={option} value={String(option)}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeftIcon data-icon="inline-start" />
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRightIcon data-icon="inline-end" />
        </Button>
      </div>
    </div>
  );
};

export default TablePagination;
