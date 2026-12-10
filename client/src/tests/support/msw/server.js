import { setupServer } from 'msw/node';

import { handlers } from '@tests/support/msw/handlers.js';

// The mock API for tests. Started and reset in setup.js. Override a handler in one test with
// server.use(http.get(apiUrl(...), () => HttpResponse.json(...))).
export const server = setupServer(...handlers);
