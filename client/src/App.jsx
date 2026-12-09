import { useSelector } from 'react-redux';
import { RouterProvider } from 'react-router';

import { Toaster } from '@core/ui/sonner.jsx';
import { TooltipProvider } from '@core/ui/tooltip.jsx';
import { useThemeSync } from '@hooks/useThemeSync.js';
import { router } from '@routes/index.jsx';
import { selectTheme } from '@store/slices/themeSlice.js';

const App = () => {
  useThemeSync();
  const theme = useSelector(selectTheme);

  return (
    <TooltipProvider>
      <RouterProvider router={router} />
      <Toaster position="top-right" theme={theme} />
    </TooltipProvider>
  );
};

export default App;
