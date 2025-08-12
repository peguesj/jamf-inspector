/**
 * Frontend API Client with CORS-proxied backend integration
 * Handles all communication with the backend API orchestration system
 */

import { LogLevel, LogScope } from './loggerClient';

export interface BackendConfig {
  jamf: {
    apiUrl: string;
    apiKey: string;
    serverName: string;
    version: string;
    lastUpdated: string;
  };
  llm: {
    provider: string;
    model: string;
    apiKey: string;
    apiUrl: string;
    rateLimit: number;
    tokenLimit: number;
    timeout: number;
  };
  notifications: {
    enabled: boolean;
    webhook: string;
  };
  ui: {
    defaultTheme: string;
    enableAccessibility: boolean;
  };
  backendApiUrl: string;
  frontendBaseUrl: string;
  configFileLocation: string;
}

export interface ProxyRequest {
  baseURL: string;
  path: string;
  method?: string;
  headers?: Record<string, string>;
  body?: any;
  username: string;
  password: string;
}

export interface ProxyResponse {
  status: number;
  data: any;
  headers: Record<string, string>;
  correlationId: string;
}

export interface ApiConfiguration {
  baseUrl: string;
  classicApiPath: string;
  proApiPath: string;
  authConfig: {
    type: 'bearer' | 'basic';
    tokenEndpoint?: string;
    refreshEndpoint?: string;
  };
  endpoints: Array<{
    path: string;
    method: string;
    summary?: string;
    description?: string;
    parameters?: any[];
    responses?: Record<string, any>;
    tags?: string[];
  }>;
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  scope: LogScope;
  message: string;
  data?: any;
  correlationId?: string;
  stack?: string;
}

class ApiClient {
  private baseUrl: string;
  private debugLogger?: (message: string) => void;

  constructor(debugLogger?: (message: string) => void) {
    // Determine backend API URL
    const protocol = window.location.protocol;
    let backendHost = window.location.hostname;
    if (backendHost === 'localhost' || backendHost === '127.0.0.1') {
      backendHost = window.location.host.split(':')[0] || backendHost;
    }
    this.baseUrl = `${protocol}//${backendHost}`;
    this.debugLogger = debugLogger;
  }

  private log(message: string, data?: any): void {
    if (this.debugLogger) {
      this.debugLogger(`[ApiClient] ${message}${data ? ` | ${JSON.stringify(data)}` : ''}`);
    }
  }

  /**
   * Get backend configuration
   */
  async getConfig(): Promise<BackendConfig | null> {
    try {
      this.log('Fetching backend configuration');
      const response = await fetch(`${this.baseUrl}/api/config`);
      if (!response.ok) {
        throw new Error(`Config fetch failed: ${response.status}`);
      }
      const config = await response.json();
      this.log('Backend configuration retrieved successfully', { configKeys: Object.keys(config.config) });
      return config.config;
    } catch (error) {
      this.log('Failed to fetch backend configuration', { error: (error as Error).message });
      return null;
    }
  }

  /**
   * Proxy request to Jamf API through backend
   */
  async proxyRequest(request: ProxyRequest): Promise<ProxyResponse> {
    this.log('Initiating proxy request', { 
      baseURL: request.baseURL, 
      path: request.path, 
      method: request.method 
    });

    try {
      const response = await fetch(`${this.baseUrl}/api/proxy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(request)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`Proxy request failed: ${response.status} - ${errorData.error || 'Unknown error'}`);
      }

      const data = await response.json();
      this.log('Proxy request completed successfully', { 
        status: data.status, 
        correlationId: data.correlationId 
      });
      
      return data;
    } catch (error) {
      this.log('Proxy request failed', { error: (error as Error).message });
      throw error;
    }
  }

  /**
   * Orchestrate Jamf API discovery
   */
  async orchestrateApis(
    baseUrl: string, 
    username: string, 
    password: string
  ): Promise<ApiConfiguration> {
    this.log('Starting API orchestration', { baseUrl, username });

    try {
      const response = await fetch(`${this.baseUrl}/api/orchestrate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ baseUrl, username, password })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`API orchestration failed: ${response.status} - ${errorData.error || 'Unknown error'}`);
      }

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'API orchestration failed');
      }

      this.log('API orchestration completed successfully', { 
        endpointCount: data.configuration.endpoints.length 
      });

      return data.configuration;
    } catch (error) {
      this.log('API orchestration failed', { error: (error as Error).message });
      throw error;
    }
  }

  /**
   * Validate proxy configuration
   */
  async validateProxy(
    baseURL: string, 
    username: string, 
    password: string
  ): Promise<{ valid: boolean; configuration?: ApiConfiguration; error?: string }> {
    this.log('Validating proxy configuration', { baseURL, username });

    try {
      const response = await fetch(`${this.baseUrl}/api/proxy/validate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ baseURL, username, password })
      });

      const data = await response.json();
      
      this.log('Proxy validation completed', { 
        valid: data.valid, 
        correlationId: data.correlationId 
      });

      return data;
    } catch (error) {
      this.log('Proxy validation failed', { error: (error as Error).message });
      return { valid: false, error: (error as Error).message };
    }
  }

  /**
   * Get system logs with filtering
   */
  async getLogs(filters?: {
    level?: LogLevel;
    scope?: LogScope;
    since?: Date;
    limit?: number;
  }): Promise<{ logs: LogEntry[]; stats: any }> {
    try {
      const params = new URLSearchParams();
      if (filters?.level !== undefined) params.append('level', filters.level.toString());
      if (filters?.scope) params.append('scope', filters.scope);
      if (filters?.since) params.append('since', filters.since.toISOString());
      if (filters?.limit) params.append('limit', filters.limit.toString());

      const response = await fetch(`${this.baseUrl}/api/logs?${params.toString()}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch logs: ${response.status}`);
      }

      const data = await response.json();
      this.log('System logs retrieved successfully', { 
        logCount: data.logs.length, 
        totalLogs: data.stats.totalLogs 
      });

      return data;
    } catch (error) {
      this.log('Failed to fetch system logs', { error: (error as Error).message });
      throw error;
    }
  }

  /**
   * Clear system logs
   */
  async clearLogs(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/logs`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error(`Failed to clear logs: ${response.status}`);
      }

      this.log('System logs cleared successfully');
      return true;
    } catch (error) {
      this.log('Failed to clear system logs', { error: (error as Error).message });
      return false;
    }
  }

  /**
   * Get detailed health information
   */
  async getDetailedHealth(): Promise<any> {
    try {
      const response = await fetch(`${this.baseUrl}/health/detailed`);
      if (!response.ok) {
        throw new Error(`Health check failed: ${response.status}`);
      }

      const data = await response.json();
      this.log('Detailed health information retrieved', { 
        status: data.status, 
        uptime: data.uptime 
      });

      return data;
    } catch (error) {
      this.log('Failed to get detailed health', { error: (error as Error).message });
      throw error;
    }
  }

  /**
   * Get available endpoints
   */
  async getEndpoints(): Promise<any[]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/endpoints`);
      if (!response.ok) {
        throw new Error(`Failed to fetch endpoints: ${response.status}`);
      }

      const data = await response.json();
      this.log('Available endpoints retrieved', { count: data.count });

      return data.endpoints;
    } catch (error) {
      this.log('Failed to fetch endpoints', { error: (error as Error).message });
      throw error;
    }
  }
}

// Global API client instance
export const apiClient = new ApiClient();