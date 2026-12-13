import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router';

import { TooltipProvider } from '@core/ui/tooltip.jsx';
import { createStore } from '@store/index.js';

// A client per test: no retries, so a failure shows at once, and no shared cache between tests.
const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false },
    },
  });

/**
 * Renders `ui` inside the app's providers: a fresh Redux store (from `preloadedState`), a fresh
 * React Query client and a memory router at `route`. Returns RTL's result plus `user` (a
 * user-event instance), `store` and `queryClient`.
 */
export const renderWithProviders = (
  ui,
  {
    preloadedState,
    store = createStore(preloadedState),
    queryClient = createTestQueryClient(),
    route = '/',
    ...renderOptions
  } = {},
) => {
  const Wrapper = ({ children }) => (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
        </TooltipProvider>
      </QueryClientProvider>
    </Provider>
  );

  return {
    user: userEvent.setup(),
    store,
    queryClient,
    ...render(ui, { wrapper: Wrapper, ...renderOptions }),
  };
};
