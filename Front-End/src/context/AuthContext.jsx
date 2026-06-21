import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

const AuthContext = createContext(null);

/**
 * AuthProvider fetches the verified user identity from /api/me on mount.
 * The role returned here comes from the database (via service key), NOT from
 * localStorage. Tampering with localStorage has zero effect on this value.
 */
export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);   // { user_id, email, full_name, role }
  const [loading, setLoading] = useState(true);

  const fetchMe = useCallback(async () => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res  = await fetch(`${API_BASE_URL}/api/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  const isOperator  = user?.role === 'OPERATOR';
  const isAdmin     = user?.role === 'ADMIN' || user?.role === 'SUPER ADMIN';
  const displayName = user?.full_name || user?.email?.split('@')[0] || 'Admin';

  return (
    <AuthContext.Provider value={{ user, loading, isOperator, isAdmin, displayName, refreshUser: fetchMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
