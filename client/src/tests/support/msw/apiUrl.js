import config from '@config/index.js';

// The full URL MSW should match for an API path from API_PATHS, e.g. apiUrl(API_PATHS.AUTH.REFRESH).
export const apiUrl = (path) => `${config.api.baseUrl}${path}`;
