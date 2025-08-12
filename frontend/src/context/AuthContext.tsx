import React, { createContext, useContext, useState, useEffect } from 'react';
import { JamfAuthOptions } from '../api/jamfAuth';

interface AuthContextType {
  auth: JamfAuthOptions | null;
  setAuth: (auth: JamfAuthOptions) => void;
  clearAuth: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [auth, setAuthState] = useState<JamfAuthOptions | null>(() => {
    // Load from localStorage on init
    const stored = localStorage.getItem('jamfAuth');
    return stored ? JSON.parse(stored) : null;
  });

  useEffect(() => {
    // Save to localStorage when auth changes
    if (auth) {
      localStorage.setItem('jamfAuth', JSON.stringify(auth));
    } else {
      localStorage.removeItem('jamfAuth');
    }
  }, [auth]);

  const setAuth = (newAuth: JamfAuthOptions) => {
    setAuthState(newAuth);
  };

  const clearAuth = () => {
    setAuthState(null);
  };

  const isAuthenticated = !!auth?.baseURL && !!auth?.username && !!auth?.password;

  return (
    <AuthContext.Provider value={{ auth, setAuth, clearAuth, isAuthenticated }}>
      {children}
    </AuthContext.Provider>
  );
};