// Centralized HTTP client for the Mission SDE API.
//
// Handles: base URL from VITE_API_BASE_URL, JSON request/response,
// Authorization header injection, unwrapping the backend's
// { success, data, meta } / { success, error } envelope, and a single
// automatic refresh-and-retry on 401 (with de-duplication so N
// simultaneous 401s only trigger one refresh call).

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1';

/** Normalized error shape thrown by every apiClient call. */
export class ApiClientError extends Error {
  constructor({ message, code, status, details }) {
    super(message || 'Something went wrong');
    this.name = 'ApiClientError';
    this.code = code || 'UNKNOWN_ERROR';
    this.status = status ?? null;
    this.details = details;
  }
}

// --- Access token lives in memory only. The refresh token is an
// httpOnly cookie the browser manages entirely on its own; the frontend
// never sees or stores it directly. ---
let accessToken = null;
let onAuthExpired = null;
let refreshTerminallyFailed = false;

export function setAccessToken(token) {
  accessToken = token;
  if (token) {
    refreshTerminallyFailed = false;
  }
}

export function getAccessToken() {
  return accessToken;
}

/** Registered by AuthContext; called when a refresh attempt fails so the app can clear state and redirect to login. */
export function setOnAuthExpired(handler) {
  onAuthExpired = handler;
}

// De-dupe concurrent refresh attempts: every request that hits a 401
// while a refresh is already in flight awaits the same promise instead
// of firing its own /auth/refresh call.
let refreshPromise = null;

async function performRefresh() {
  if (refreshTerminallyFailed) {
    throw new ApiClientError({
      message: 'Session expired',
      code: 'UNAUTHORIZED',
      status: 401,
    });
  }

  if (!refreshPromise) {
    refreshPromise = fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include', // send the httpOnly refresh cookie
    })
      .then(async (res) => {
        const body = await res.json().catch(() => null);
        if (!res.ok || !body?.success) {
          const error = new ApiClientError({
            message: body?.error?.message || 'Session expired',
            code: body?.error?.code || 'UNAUTHORIZED',
            status: res.status,
          });
          if ([401, 403, 409].includes(error.status)) {
            refreshTerminallyFailed = true;
          }
          throw error;
        }
        setAccessToken(body.data.accessToken);
        return body.data;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function refreshSession() {
  return performRefresh();
}

async function parseResponse(res) {
  const isJson = res.headers.get('content-type')?.includes('application/json');
  const body = isJson ? await res.json().catch(() => null) : null;

  if (!res.ok || !body?.success) {
    throw new ApiClientError({
      message: body?.error?.message || res.statusText || 'Request failed',
      code: body?.error?.code || 'UNKNOWN_ERROR',
      status: res.status,
      details: body?.error?.details,
    });
  }

  return body.data;
}

/**
 * @param {string} path - path relative to VITE_API_BASE_URL, e.g. '/dashboard'
 * @param {object} [options]
 * @param {string} [options.method]
 * @param {object} [options.body]
 * @param {boolean} [options.auth=true] - attach Authorization header
 * @param {boolean} [options._isRetry] - internal: prevents infinite refresh loops
 */
export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, auth = true, _isRetry = false } = options;

  const headers = { 'Content-Type': 'application/json' };
  if (auth && accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      credentials: 'include',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (networkErr) {
    throw new ApiClientError({
      message: 'Network error — check your connection and try again.',
      code: 'NETWORK_ERROR',
      status: null,
    });
  }

  if (res.status === 401 && auth && !_isRetry) {
    // Access token expired (or missing) — try exactly one refresh, then
    // retry the original request once. If refresh itself fails, clear
    // auth state and let the app redirect to login.
    try {
      await performRefresh();
    } catch (refreshErr) {
      setAccessToken(null);
      onAuthExpired?.();
      throw refreshErr;
    }
    return apiRequest(path, { ...options, _isRetry: true });
  }

  return parseResponse(res);
}

export const apiClient = {
  get: (path, options) => apiRequest(path, { ...options, method: 'GET' }),
  post: (path, body, options) => apiRequest(path, { ...options, method: 'POST', body }),
  patch: (path, body, options) => apiRequest(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => apiRequest(path, { ...options, method: 'DELETE' }),
};
