import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { apiClient, refreshSession, setAccessToken, setOnAuthExpired, ApiClientError } from '../services/apiClient';

const AuthContext = createContext(null);
let bootstrapRefreshPromise = null;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // 'checking' | 'authenticated' | 'unauthenticated'
  const [status, setStatus] = useState('checking');
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const clearAuth = useCallback(() => {
    setAccessToken(null);
    if (mounted.current) {
      setUser(null);
      setStatus('unauthenticated');
    }
  }, []);

  // Wire apiClient -> if a refresh ever fails mid-session, drop back to
  // the unauthenticated state so ProtectedRoute sends the user to login.
  useEffect(() => {
    setOnAuthExpired(clearAuth);
    return () => setOnAuthExpired(null);
  }, [clearAuth]);

  // On mount, try a silent refresh (the httpOnly refresh cookie may
  // still be valid from a previous session) to restore access without
  // forcing a re-login on every page reload.
  useEffect(() => {
    (async () => {
      try {
        bootstrapRefreshPromise ??= refreshSession().finally(() => {
          bootstrapRefreshPromise = null;
        });
        const data = await bootstrapRefreshPromise;
        setAccessToken(data.accessToken);
        setUser(data.user);
        setStatus('authenticated');
      } catch {
        setStatus('unauthenticated');
      }
    })();
  }, []);

  const register = useCallback(async ({ email, password, name }) => {
    const data = await apiClient.post('/auth/register', { email, password, name }, { auth: false });
    setAccessToken(data.accessToken);
    setUser(data.user);
    setStatus('authenticated');
    return data.user;
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const data = await apiClient.post('/auth/login', { email, password }, { auth: false });
    setAccessToken(data.accessToken);
    setUser(data.user);
    setStatus('authenticated');
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Logout is best-effort — even if the request fails, clear local state.
    }
    clearAuth();
  }, [clearAuth]);

  const updateAuthUser = useCallback((nextUser) => {
    if (mounted.current) {
      setUser(nextUser);
    }
  }, []);

  const value = {
    user,
    status,
    isAuthenticated: status === 'authenticated',
    isChecking: status === 'checking',
    register,
    login,
    logout,
    clearAuth,
    updateAuthUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}

export { ApiClientError };
