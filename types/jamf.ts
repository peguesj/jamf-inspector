export interface JamfServerConnectionTest {
  success: boolean;
  serverUrl: string;
  version: string;
  apis: {
    classic: {
      available: boolean;
      docUrl: string;
      schemaUrl: string;
    };
    pro: {
      available: boolean;
      docUrl: string;
      schemaUrl: string;
    };
  };
  error?: string;
}

export interface JamfConnection {
  isConnected: boolean;
  serverUrl?: string;
  username?: string;
  version?: string;
  lastUpdated?: string;
  host?: string;
}

export interface JamfCredentials {
  serverUrl: string;
  username: string;
  password: string;
}