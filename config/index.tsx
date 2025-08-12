import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { JamfInspectorConfig } from '../types/models.ts';

/**
 * Try to load environment variables from .env file
 * Returns true if successful, false otherwise
 */
function tryLoadEnv(): boolean {
  try {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    const projectRoot = path.resolve(__dirname, '..');
    const envPath = path.join(projectRoot, '.env');
    
    if (fs.existsSync(envPath)) {
      dotenv.config({ path: envPath });
      return true;
    }
  } catch (error) {
    console.warn('Failed to load .env file:', error);
  }
  return false;
}

/**
 * Create default config from environment variables or fallback values
 */
function createDefaultConfig(): JamfInspectorConfig {
  tryLoadEnv(); // Load env vars if available
  
  return {
    jamf: {
      apiUrl: process.env.JAMF_URL || '',
      apiKey: process.env.JAMF_API_KEY || '',
      serverName: process.env.JAMF_SERVER_NAME || '',
      version: process.env.JAMF_VERSION || '',
      lastUpdated: new Date().toISOString(),
      username: process.env.JAMF_USERNAME,
      password: process.env.JAMF_PASSWORD,
      timeout: process.env.JAMF_TIMEOUT ? parseInt(process.env.JAMF_TIMEOUT) : 30000
    },
    llm: {
      provider: (process.env.LLM_PROVIDER as any) || 'OpenAI',
      model: process.env.LLM_MODEL || 'gpt-4o',
      apiKey: process.env.LLM_API_KEY || process.env.OPENAI_API_KEY || '',
      apiUrl: process.env.LLM_API_URL || '',
      rateLimit: process.env.LLM_RATE_LIMIT ? parseInt(process.env.LLM_RATE_LIMIT) : 60,
      tokenLimit: process.env.LLM_TOKEN_LIMIT ? parseInt(process.env.LLM_TOKEN_LIMIT) : 4096,
      timeout: process.env.LLM_TIMEOUT ? parseInt(process.env.LLM_TIMEOUT) : 30000
    },
    notifications: {
      enabled: process.env.NOTIFICATIONS_ENABLED === 'true',
      webhook: process.env.NOTIFICATIONS_WEBHOOK || ''
    },
    ui: {
      defaultTheme: (process.env.UI_DEFAULT_THEME as any) || 'system',
      enableAccessibility: process.env.UI_ENABLE_ACCESSIBILITY !== 'false'
    },
    backendApiUrl: process.env.BACKEND_API_URL || `http://localhost:${process.env.PORT || 3001}/api`,
    frontendBaseUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
    configFileLocation: ''
  };
}

/**
 * Loads and validates the Jamf Inspector config file
 * Falls back to environment variables and then to default values
 * @returns { config: JamfInspectorConfig, configFileLocation: string }
 */
export function loadConfig(): { config: JamfInspectorConfig; configFileLocation: string } {
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);
  const configFileLocation = path.resolve(__dirname, 'jamf-inspector.config.json');
  
  let config: JamfInspectorConfig;
  
  try {
    // Try to load config file first
    const raw = fs.readFileSync(configFileLocation, 'utf-8');
    config = JSON.parse(raw);
    
    // Merge with environment variables (env vars take precedence for sensitive data)
    tryLoadEnv();
    if (process.env.JAMF_URL) config.jamf.apiUrl = process.env.JAMF_URL;
    if (process.env.JAMF_USERNAME) config.jamf.username = process.env.JAMF_USERNAME;
    if (process.env.JAMF_PASSWORD) config.jamf.password = process.env.JAMF_PASSWORD;
    if (process.env.JAMF_API_KEY) config.jamf.apiKey = process.env.JAMF_API_KEY;
    if (process.env.JAMF_TIMEOUT) config.jamf.timeout = parseInt(process.env.JAMF_TIMEOUT);
    
  } catch (error) {
    console.warn(`Config file not found or invalid at ${configFileLocation}, using defaults from environment`);
    config = createDefaultConfig();
  }
  
  config.configFileLocation = configFileLocation;
  return { config, configFileLocation };
}
