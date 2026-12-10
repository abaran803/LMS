import { TriangleAlertIcon } from 'lucide-react';

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@core/ui/empty.jsx';
import { Button } from '@core/ui/button.jsx';
import ApiError from '@services/ApiError.js';

const FALLBACK_MESSAGE = 'Something went wrong. Please try again.';

/**
 * Shown in place of content that failed to load, e.g. a query's first load:
 * `if (isError) return <ErrorState error={error} onRetry={refetch} />`.
 * Only an `ApiError`'s message is shown (it is safe); any other error gets a generic one.
 * `action` replaces the default "Try again" button.
 */
const ErrorState = ({ title = 'Couldn’t load this', error, onRetry, action, className }) => {
  const message = error instanceof ApiError ? error.message : FALLBACK_MESSAGE;
  const content = action ?? (onRetry && <Button onClick={() => onRetry()}>Try again</Button>);

  return (
    <Empty className={className}>
      <EmptyHeader>
        <EmptyMedia variant="icon" className="bg-destructive-soft text-destructive">
          <TriangleAlertIcon />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{message}</EmptyDescription>
      </EmptyHeader>
      {content && <EmptyContent>{content}</EmptyContent>}
    </Empty>
  );
};

export default ErrorState;
