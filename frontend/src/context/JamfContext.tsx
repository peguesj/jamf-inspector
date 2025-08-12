import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface JamfConnection {
  isConnected: boolean;
  serverUrl?: string;
  host?: string;
  port?: string;
  username?: string;
  version?: string;
  lastUpdated?: string;
  apis?: {
    classic: { available: boolean };
    pro: { available: boolean };
  };
}

interface JamfContextType {
  connection: JamfConnection;
  refreshConnection: () => Promise<void>;
  clearConnection: () => void;
}

const JamfContext = createContext<JamfContextType | undefined>(undefined);

export const JamfProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [connection, setConnection] = useState<JamfConnection>({
    isConnected: false
  });

  const refreshConnection = async () => {
    try {
      // Check localStorage first
      const hasConnection = localStorage.getItem('jamfConnectionActive') === 'true';
      
      if (!hasConnection) {
        setConnection({ isConnected: false });
        return;
      }

      // Fetch current config from backend
      const res = await fetch('/api/config');
      if (res.ok) {
        const data = await res.json();
        if (data.config?.jamf?.apiUrl) {
          const url = new URL(data.config.jamf.apiUrl);
          setConnection({
            isConnected: true,
            serverUrl: data.config.jamf.apiUrl,
            host: url.hostname,
            port: url.port || '443',
            username: data.config.jamf.username,
            version: data.config.jamf.version,
            lastUpdated: data.config.jamf.lastUpdated,
            apis: {
              classic: { available: true },
              pro: { available: true }
            }
          });
        } else {
          setConnection({ isConnected: false });
        }
      } else {
        setConnection({ isConnected: false });
      }
    } catch (error) {
      console.error('Failed to refresh Jamf connection:', error);
      setConnection({ isConnected: false });
    }
  };

  const clearConnection = () => {
    localStorage.removeItem('jamfConnectionActive');
    localStorage.removeItem('jamfHost');
    localStorage.removeItem('jamfPort');
    localStorage.removeItem('jamfUsername');
    localStorage.removeItem('jamfPassword');
    setConnection({ isConnected: false });
  };

  useEffect(() => {
    refreshConnection();
  }, []);

  return (
    <JamfContext.Provider value={{ connection, refreshConnection, clearConnection }}>
      {children}
    </JamfContext.Provider>
  );
};

export const useJamf = () => {
  const context = useContext(JamfContext);
  if (context === undefined) {
    throw new Error('useJamf must be used within a JamfProvider');
  }
  return context;
};

// Alias for compatibility
export const useJamfConnection = useJamf;