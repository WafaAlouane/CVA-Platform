/**
 * Production environment.
 * apiUrl: use relative path when frontend is served behind same host as API (e.g. reverse proxy).
 * For Docker Compose, the frontend is served by nginx which proxies /api to the backend.
 */
export const environment = {
  production: true,
  apiUrl: '/api',
};
