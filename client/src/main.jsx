import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Validates the env first: a bad config fails here, before anything renders.
import '@config/index.js';

import App from '@/App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
