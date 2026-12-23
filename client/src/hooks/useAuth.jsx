import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('pe_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('pe_token') || null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('pe_token')));

  const clearSession = useCallback(() => {
    localStorage.removeItem('pe_token');
    localStorage.removeItem('pe_user');
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const onUnauthorized = () => clearSession();
    window.addEventListener('pe:unauthorized', onUnauthorized);
    return () => window.removeEventListener('pe:unauthorized', onUnauthorized);
  }, [clearSession]);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    let mounted = true;
    api
      .get('/auth/me')
      .then((res) => {
        if (mounted && res.data?.user) {
          setUser(res.data.user);
          localStorage.setItem('pe_user', JSON.stringify(res.data.user));
        }
      })
      .catch(() => {
        if (mounted) clearSession();
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [token, clearSession]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const { token: newToken, user: loggedUser } = res.data;
    localStorage.setItem('pe_token', newToken);
    localStorage.setItem('pe_user', JSON.stringify(loggedUser));
    setToken(newToken);
    setUser(loggedUser);
    return loggedUser;
  };

  const register = async ({ name, email, password, phone }) => {
    const res = await api.post('/auth/register', { name, email, password, phone });
    const { token: newToken, user: registeredUser } = res.data;
    localStorage.setItem('pe_token', newToken);
    localStorage.setItem('pe_user', JSON.stringify(registeredUser));
    setToken(newToken);
    setUser(registeredUser);
    return registeredUser;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors during logout
    }
    clearSession();
  };

  const refreshUser = (nextUser) => {
    setUser(nextUser);
    localStorage.setItem('pe_user', JSON.stringify(nextUser));
  };

  const can = useCallback(
    (permission) => {
      if (!user) return false;
      if (user.role === 'admin') return true;
      return Boolean(user.permissions?.[permission]);
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        isAdmin: user?.role === 'admin',
        can,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};

