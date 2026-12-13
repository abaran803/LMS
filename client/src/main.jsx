import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';

// Validates the env first: a bad config fails here, before anything renders.
import '@config/index.js';

import App from '@/App.jsx';
import { store } from '@store/index.js';
import '@styles/index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
);
