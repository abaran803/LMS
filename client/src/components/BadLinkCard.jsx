import { LinkIcon } from 'lucide-react';

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@core/ui/empty.jsx';

/**
 * "This link doesn't work": for an emailed link (verify email, reset password) whose token is
 * missing, used, replaced or expired. `children` is the way on, e.g. a button to get a new link.
 */
const BadLinkCard = ({ description, children }) => (
  <div className="rounded-xl border bg-card p-6 text-card-foreground shadow-xs">
    <Empty className="p-0">
      <EmptyHeader>
        <EmptyMedia variant="icon" className="bg-destructive-soft text-destructive">
          <LinkIcon />
        </EmptyMedia>
        <EmptyTitle>This link doesn’t work</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {children && <EmptyContent>{children}</EmptyContent>}
    </Empty>
  </div>
);

export default BadLinkCard;
