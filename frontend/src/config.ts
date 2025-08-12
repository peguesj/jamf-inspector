
import { JamfInspectorConfig } from '../../types/models.js';

export interface OrchestrationSummary {
  baseUrl: string;
  endpoints: number;
  discoveredAt?: string;
  hasSchemas: boolean;
  tokenInfo?: { username: string; expiresEpoch: number };
}

export interface LoadedConfigResult {
  config: JamfInspectorConfig;
  configFileLocation: string;
  orchestrations?: OrchestrationSummary[];
  tokens?: Array<{ baseUrl: string; expiresEpoch: number; username: string }>;
}

export async function loadConfig(): Promise<LoadedConfigResult> {
  try {
    // Use relative path - Vite will proxy to backend
    const res = await fetch('/api/config');
    if (!res.ok) throw new Error('Failed to load config');
  const parsed = await res.json();
  const { config, configFileLocation, orchestrations, tokens } = parsed;
  return { config, configFileLocation, orchestrations, tokens };
  } catch {
    // Fallback to default config
    const fallback: JamfInspectorConfig = {
      jamf: {
        apiUrl: '',
        apiKey: '',
        serverName: '',
        version: '',
        lastUpdated: ''
      },
      llm: {
        provider: 'OpenAI',
        model: 'gpt-4o',
        apiKey: '',
        apiUrl: '',
        rateLimit: 60,
        tokenLimit: 4096,
        timeout: 30000
      },
      notifications: {
        enabled: true,
        webhook: ''
      },
      ui: {
        defaultTheme: 'system',
        enableAccessibility: true
      },
      backendApiUrl: '',
      frontendBaseUrl: '',
      configFileLocation: '/config/jamf-inspector.config.json'
    };
  return { config: fallback, configFileLocation: fallback.configFileLocation || '', orchestrations: [], tokens: [] };
    
  }
}
