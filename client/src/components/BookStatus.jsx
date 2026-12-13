import { Badge } from '@core/ui/badge.jsx';
import { cn } from '@utils/cn.js';

/**
 * A book's availability: `Available` (primary) or `Unavailable` (muted), with a dot. The server
 * only says whether a book can be borrowed now, so on loan and reserved are both `Unavailable`.
 */
export const AvailabilityBadge = ({ isAvailable }) => (
  <Badge
    variant={isAvailable ? 'default' : 'secondary'}
    className={cn(
      'gap-1.5 font-semibold',
      isAvailable ? 'bg-primary-soft text-primary' : 'text-muted-foreground',
    )}
  >
    <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
    {isAvailable ? 'Available' : 'Unavailable'}
  </Badge>
);
