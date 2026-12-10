import { Spinner } from '@core/ui/spinner.jsx';
import { cn } from '@utils/cn.js';

/**
 * A centred spinner for a page or section that is loading. Fills its parent; pass
 * `className="min-h-svh"` to fill the screen (the router's first-load fallback does).
 */
const PageLoader = ({ className }) => (
  <div className={cn('flex flex-1 items-center justify-center p-6', className)}>
    <Spinner className="size-6 text-muted-foreground" />
  </div>
);

export default PageLoader;
