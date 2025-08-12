import React, { createContext, useContext, useState, useCallback } from 'react';

export interface GlobalStatus {
  loading: boolean;
  error: string;
  lastUpdated: string;
  showDebugLog: boolean;
  debugLogTheme: 'light' | 'dark';
  jamfNativeRouting: {
    enabled: boolean;
    connected: boolean;
    serverUrl?: string;
    username?: string;
    version?: string;
    connectedAt?: string;
  };
  setLoading: (loading: boolean) => void;
  setError: (error: string) => void;
  setLastUpdated: (lastUpdated: string) => void;
  setShowDebugLog: (show: boolean) => void;
  setDebugLogTheme: (theme: 'light' | 'dark') => void;
  setJamfNativeRouting: (routing: Partial<GlobalStatus['jamfNativeRouting']>) => void;
}

const GlobalStatusContext = createContext<GlobalStatus | undefined>(undefined);

export const GlobalStatusProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState('');
  const [showDebugLog, setShowDebugLog] = useState(false);
  const [debugLogTheme, setDebugLogTheme] = useState<'light' | 'dark'>('light');
  const [jamfNativeRouting, setJamfNativeRoutingState] = useState(() => {
    // Load from localStorage on init
    try {
      const stored = localStorage.getItem('jamfNativeConnection');
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          enabled: !!parsed.connected,
          connected: !!parsed.connected,
          serverUrl: parsed.serverUrl,
          username: parsed.username,
          version: parsed.version,
          connectedAt: parsed.connectedAt
        };
      }
    } catch (e) {
      console.error('Failed to load jamf native routing state:', e);
    }
    return {
      enabled: false,
      connected: false
    };
  });

  const setLoadingCb = useCallback((l: boolean) => setLoading(l), []);
  const setErrorCb = useCallback((e: string) => setError(e), []);
  const setLastUpdatedCb = useCallback((d: string) => setLastUpdated(d), []);
  const setShowDebugLogCb = useCallback((show: boolean) => setShowDebugLog(show), []);
  const setDebugLogThemeCb = useCallback((theme: 'light' | 'dark') => setDebugLogTheme(theme), []);
  const setJamfNativeRoutingCb = useCallback((updates: Partial<GlobalStatus['jamfNativeRouting']>) => {
    setJamfNativeRoutingState(prev => ({ ...prev, ...updates }));
  }, []);

  return (
    <GlobalStatusContext.Provider value={{ 
      loading, 
      error, 
      lastUpdated, 
      showDebugLog, 
      debugLogTheme,
      jamfNativeRouting,
      setLoading: setLoadingCb, 
      setError: setErrorCb, 
      setLastUpdated: setLastUpdatedCb,
      setShowDebugLog: setShowDebugLogCb,
      setDebugLogTheme: setDebugLogThemeCb,
      setJamfNativeRouting: setJamfNativeRoutingCb
    }}>
      {children}
    </GlobalStatusContext.Provider>
  );
};

export const useGlobalStatus = () => {
  const ctx = useContext(GlobalStatusContext);
  if (!ctx) throw new Error('useGlobalStatus must be used within GlobalStatusProvider');
  return ctx;
};
