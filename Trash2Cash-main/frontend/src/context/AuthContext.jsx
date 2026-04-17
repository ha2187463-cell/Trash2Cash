import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { endpoints } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('trash2cash_user');
    if (!stored) {
      return null;
    }

    try {
      return JSON.parse(stored);
    } catch {
      localStorage.removeItem('trash2cash_user');
      localStorage.removeItem('trash2cash_token');
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('trash2cash_token')));

  useEffect(() => {
    if (!localStorage.getItem('trash2cash_token')) {
      setLoading(false);
      return;
    }

    endpoints.me()
      .then((data) => {
        setUser(data.user);
        localStorage.setItem('trash2cash_user', JSON.stringify(data.user));
      })
      .catch(() => {
        localStorage.removeItem('trash2cash_token');
        localStorage.removeItem('trash2cash_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const value = useMemo(() => ({
    user,
    loading,
    isAdmin: user?.role === 'admin',
    async login(payload) {
      const data = await endpoints.login(payload);
      localStorage.setItem('trash2cash_token', data.token);
      localStorage.setItem('trash2cash_user', JSON.stringify(data.user));
      setUser(data.user);
      return data.user;
    },
    async register(payload) {
      const data = await endpoints.register(payload);
      localStorage.setItem('trash2cash_token', data.token);
      localStorage.setItem('trash2cash_user', JSON.stringify(data.user));
      setUser(data.user);
      return data.user;
    },
    logout() {
      localStorage.removeItem('trash2cash_token');
      localStorage.removeItem('trash2cash_user');
      setUser(null);
    },
    setUser
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
