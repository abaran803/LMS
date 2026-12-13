import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { useSelector } from 'react-redux';
import { RouterProvider } from 'react-router';

import PageLoader from '@core/PageLoader.jsx';
import { Toaster } from '@core/ui/sonner.jsx';
import { TooltipProvider } from '@core/ui/tooltip.jsx';
import { useRestoreSession } from '@hooks/useRestoreSession.js';
import { useThemeSync } from '@hooks/useThemeSync.js';
import { router } from '@routes/index.jsx';
import { queryClient } from '@services/queryClient.js';
import { selectTheme } from '@store/slices/themeSlice.js';

const App = () => {
  useThemeSync();
  // The guards read the session, so the router waits until a saved session is restored.
  const isRestoringSession = useRestoreSession();
  const theme = useSelector(selectTheme);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        {isRestoringSession ? (
          <PageLoader className="min-h-svh" />
        ) : (
          <RouterProvider router={router} />
        )}
        <Toaster position="top-right" theme={theme} />
      </TooltipProvider>
      {/* Renders nothing in a production build. */}
      <ReactQueryDevtools />
    </QueryClientProvider>
  );
};

export default App;
