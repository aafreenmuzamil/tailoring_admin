import { createContext, useContext, useEffect, useState } from 'react';
import {
  fetchCurrentAdmin,
  loginAdmin,
  logoutAdmin,
  verifyRegistrationOtp,
} from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    fetchCurrentAdmin()
      .then((res) => {
        if (isMounted) setAdmin(res.data);
      })
      .catch(() => {
        if (isMounted) setAdmin(null);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const login = async (credentials) => {
    const res = await loginAdmin(credentials);
    setAdmin(res.data);
    return res.data;
  };

  const verifyRegistration = async (payload) => {
    const res = await verifyRegistrationOtp(payload);
    setAdmin(res.data);
    return res.data;
  };

  const logout = async () => {
    try {
      await logoutAdmin();
    } finally {
      setAdmin(null);
    }
  };

  return (
    <AuthContext.Provider value={{ admin, loading, login, verifyRegistration, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
