import { Link, useRouteError } from 'react-router';

import config from '@config/index.js';
import { ROUTES } from '@constants/routes.js';
import ErrorState from '@core/ErrorState.jsx';
import { Button } from '@core/ui/button.jsx';
import { cn } from '@utils/cn.js';

/**
 * The router's error boundary (`errorElement`): shown when a page throws while rendering or its
 * lazy chunk fails to download (e.g. after a new deploy). Reloading fixes the second and is
 * the safest retry for the first. In dev the error's message is shown under it.
 * `fullScreen` is for the root route, where no layout is left to render it in.
 */
const RouteError = ({ fullScreen = false }) => {
  const error = useRouteError();

  return (
    <div className={cn('flex flex-1 flex-col', fullScreen && 'min-h-svh')}>
      <ErrorState
        title="Something went wrong"
        action={
          <div className="flex gap-2">
            <Button onClick={() => window.location.reload()}>Reload page</Button>
            <Button variant="outline" asChild>
              <Link to={ROUTES.HOME} reloadDocument>
                Go home
              </Link>
            </Button>
          </div>
        }
      />
      {config.isDev && (
        <pre className="mx-auto mb-6 max-w-2xl overflow-auto rounded-md bg-muted p-4 text-xs whitespace-pre-wrap text-muted-foreground">
          {error instanceof Error ? (error.stack ?? error.message) : JSON.stringify(error, null, 2)}
        </pre>
      )}
    </div>
  );
};

export default RouteError;
