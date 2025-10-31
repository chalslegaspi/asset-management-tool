export const environment = {
  production: false,
  // Use the dev proxy so client code can call relative paths like "/api/..."
  // If you prefer direct backend calls, set apiBase and apiBaseUrl to "http://localhost:5000"
  apiBase: '',
  // Backwards-compat alias used by some services in this project
  apiBaseUrl: ''
};