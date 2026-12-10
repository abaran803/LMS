import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { useSelector } from 'react-redux';
import { RouterProvider } from 'react-router';

import { Toaster } from '@core/ui/sonner.jsx';
import { TooltipProvider } from '@core/ui/tooltip.jsx';
import { useThemeSync } from '@hooks/useThemeSync.js';
import { router } from '@routes/index.jsx';
import { queryClient } from '@services/queryClient.js';
import { selectTheme } from '@store/slices/themeSlice.js';

const App = () => {
  useThemeSync();
  const theme = useSelector(selectTheme);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <RouterProvider router={router} />
        <Toaster position="top-right" theme={theme} />
      </TooltipProvider>
      {/* Renders nothing in a production build. */}
      <ReactQueryDevtools />
    </QueryClientProvider>
  );
};

export default App;
