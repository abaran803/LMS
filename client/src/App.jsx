import { RouterProvider } from 'react-router';

import { Toaster } from '@core/ui/sonner.jsx';
import { TooltipProvider } from '@core/ui/tooltip.jsx';
import { router } from '@routes/index.jsx';

export default function App() {
  return (
    <TooltipProvider>
      <RouterProvider router={router} />
      <Toaster position="top-right" />
    </TooltipProvider>
  );
}
