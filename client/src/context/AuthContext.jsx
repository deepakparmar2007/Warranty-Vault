import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import api from '../services/api.js';
import { AuthContext } from './auth-context.js';

function storeSession(data, setUser) {
  if (!data?.token || !data?.user) {
    throw new Error('The authentication response did not include a token and user.');
  }

  window.localStorage.setItem('wv_token', data.token);
  setUser(data.user);
  return data.user;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const sessionVersion = useRef(0);

  const refreshUser = useCallback(async () => {
    const requestVersion = ++sessionVersion.current;
    try {
      const { data } = await api.get('/auth/me');
      if (!data?.user) {
        throw new Error('The session response did not include a user.');
      }
      if (requestVersion === sessionVersion.current) {
        setUser(data.user);
      }
      return data.user;
    } catch (error) {
      if (requestVersion === sessionVersion.current && error.response?.status === 401) {
        window.localStorage.removeItem('wv_token');
        setUser(null);
      }
      throw error;
    }
  }, []);

  const establishSession = useCallback(
    (data) => {
      sessionVersion.current += 1;
      return storeSession(data, setUser);
    },
    [],
  );

  const login = useCallback(async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    return establishSession(data);
  }, [establishSession]);

  const register = useCallback(async (details) => {
    const { data } = await api.post('/auth/register', details);
    return establishSession(data);
  }, [establishSession]);

  const logout = useCallback(async () => {
    const requestVersion = ++sessionVersion.current;
    try {
      await api.post('/auth/logout');
    } finally {
      if (requestVersion === sessionVersion.current) {
        window.localStorage.removeItem('wv_token');
        setUser(null);
      }
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const bootstrapVersion = sessionVersion.current;

    api
      .get('/auth/me')
      .then(({ data }) => {
        if (!data?.user) {
          throw new Error('The session response did not include a user.');
        }
        if (isMounted && bootstrapVersion === sessionVersion.current) {
          setUser(data.user);
        }
      })
      .catch((error) => {
        if (!isMounted) {
          return;
        }
        if (bootstrapVersion === sessionVersion.current && error.response?.status === 401) {
          window.localStorage.removeItem('wv_token');
          setUser(null);
        } else if (bootstrapVersion === sessionVersion.current) {
          console.error('Unable to restore the current session:', error.message);
        }
      })
      .finally(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refreshUser, establishSession }),
    [user, loading, login, register, logout, refreshUser, establishSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
