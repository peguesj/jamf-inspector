// Migrated from index.ts to index.mts for ESM compatibility
import cors from 'cors';
import axios from 'axios';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { loadConfig } from '../config/index.js';
import {
  createJamfClient,
  getBearerToken,
  checkTokenExpiration,
  invalidateToken,
  getValidBearerToken
} from './jamfClient.js';
import NodeCache from 'node-cache';
import fs from 'fs';

// Import modular routes
import apiRoutes from './routes/api.mjs';
import proxyRoutes from './routes/proxy.mjs';
import healthRoutes from './routes/health.mjs';
import schemaRoutes from './routes/schema.mjs';
import dynamicRoutes from './routes/dynamic.mjs';

// Import services
import { logger, LogScope } from './services/logger.mjs';
import { apiOrchestrator } from './services/apiOrchestrator.mjs';
import { listCachedTokens } from './services/tokenManager.mjs';

const app = express();
const cache = new NodeCache({ stdTTL: 300, checkperiod: 60 });

// Load config
const { config, configFileLocation } = loadConfig();

// Initialize logger
logger.info(LogScope.SYSTEM, 'Jamf Inspector Backend starting', { 
  nodeEnv: process.env.NODE_ENV || 'development',
  configLocation: configFileLocation
});

// Middleware
app.use(express.json());

// Enhanced CORS middleware for development with logging
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, Content-Length, X-Requested-With');
  res.header('Access-Control-Expose-Headers', 'Content-Type, Authorization');
  
  // Log all requests for debugging
  logger.debug(LogScope.SYSTEM, `${req.method} ${req.path}`, {
    userAgent: req.get('User-Agent'),
    origin: req.get('Origin'),
    contentType: req.get('Content-Type')
  });
  
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Simple config endpoint that works
app.get('/api/config', (req: Request, res: Response) => {
  try {
    logger.debug(LogScope.SYSTEM, 'Config endpoint requested');
    const orchestrations = Array.from(apiOrchestrator.getAllConfigurations().entries()).map(([baseUrl, cfg]) => ({
      baseUrl,
      endpoints: cfg.endpoints.length,
      discoveredAt: cfg.discoveredAt,
      hasSchemas: Boolean(cfg.schemas),
      tokenInfo: cfg.tokenInfo
    }));
    const tokens = listCachedTokens();
    res.json({ config, configFileLocation, orchestrations, tokens });
  } catch (error) {
    logger.error(LogScope.SYSTEM, 'Config endpoint failed', { error: (error as Error).message });
    res.status(500).json({ error: 'Failed to load config' });
  }
});

// Save Jamf config endpoint
app.post('/api/config/jamf', (req: Request, res: Response) => {
  try {
    const { serverUrl, username, password, host, port, version, apis } = req.body;
    
    logger.info(LogScope.JAMF, 'Saving Jamf configuration', { serverUrl, username, host, port });
    
    // Update the in-memory config
    config.jamf = {
      apiUrl: serverUrl,
      username,
      password,
      serverName: host,
      version: version || '',
      lastUpdated: new Date().toISOString(),
      timeout: 30000
    };
    
    // Write to config file
    const configPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../config/jamf-inspector.config.json');
    
    try {
      // Ensure directory exists
      const dir = path.dirname(configPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      
      // Write the config file
      fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');
      logger.info(LogScope.JAMF, 'Jamf configuration saved to file', { path: configPath });
    } catch (writeError) {
      logger.warn(LogScope.JAMF, 'Could not write to config file, config saved in memory only', { 
        error: (writeError as Error).message 
      });
    }
    
    // Store in API orchestrator for reference
    if (apis) {
      apiOrchestrator.addConfiguration(serverUrl, {
        endpoints: [],
        schemas: null,
        tokenInfo: { username, expiresEpoch: Date.now() + 3600000 }
      });
    }
    
    res.json({ 
      success: true, 
      message: 'Jamf configuration saved successfully',
      config: config.jamf
    });
  } catch (error) {
    logger.error(LogScope.JAMF, 'Failed to save Jamf configuration', { error: (error as Error).message });
    res.status(500).json({ error: 'Failed to save configuration' });
  }
});

// Mount modular routes
app.use('/api', apiRoutes);
app.use('/api/proxy', proxyRoutes);
app.use('/api/schema', schemaRoutes);
app.use('/api/dynamic', dynamicRoutes);
app.use('/health', healthRoutes);

// Jamf Pro test connection endpoint with comprehensive API discovery
app.post('/api/jamf/test-connection', async (req, res) => {
  try {
    const { serverUrl, username, password, testType } = req.body;

    // Handle different test types for step-by-step connection testing
    if (testType === 'base') {
      // Test basic server connectivity
      try {
        const response = await fetch(`${serverUrl}/healthCheck.html`, {
          method: 'GET'
        });
        return res.json({ success: response.ok || response.status === 404 });
      } catch (error) {
        return res.json({ success: false, error: (error as Error).message });
      }
    }

    if (testType === 'apis') {
      // Test API endpoint availability
      try {
        const [classicTest, proTest] = await Promise.all([
          fetch(`${serverUrl}/JSSResource/accounts`, { method: 'GET' }).catch(() => null),
          fetch(`${serverUrl}/api/v1/auth/token`, { method: 'GET' }).catch(() => null)
        ]);
        
        return res.json({
          classicApi: classicTest && classicTest.status !== 404,
          proApi: proTest && proTest.status !== 404
        });
      } catch (error) {
        return res.json({ classicApi: false, proApi: false, error: (error as Error).message });
      }
    }

    // Original full connection test
    if (!serverUrl || !username || !password) {
      return res.status(400).json({ error: 'Missing required fields: serverUrl, username, password' });
    }

    const result = {
      success: false,
      serverUrl,
      version: 'Unknown',
      apis: {
        classic: { available: false, docUrl: '', schemaUrl: '' },
        pro: { available: false, docUrl: '', schemaUrl: '' },
      },
      error: '',
    };

    // Step 1: Get Bearer token using correct endpoint
    const authUrl = `${serverUrl}/api/v1/auth/token`;
    const authResponse = await fetch(authUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    });

    if (!authResponse.ok) {
      if (authResponse.status === 401) {
        result.error = 'Authentication failed - check username and password';
        return res.json(result);
      }
      result.error = `Authentication failed (${authResponse.status})`;
      return res.json(result);
    }

    const authData = await authResponse.json();
    const bearerToken = authData.token;

    // Step 2: Test token with current user endpoint
    const testUrl = `${serverUrl}/api/v1/auth`;
    const testResponse = await fetch(testUrl, {
      headers: {
        'Authorization': `Bearer ${bearerToken}`,
        'Accept': 'application/json',
      },
    });

    if (!testResponse.ok) {
      result.error = `Token validation failed (${testResponse.status})`;
      return res.json(result);
    }

    // Step 3: Try to get Jamf Pro version
    try {
      const versionUrl = `${serverUrl}/api/jamf-pro-version`;
      const versionResponse = await fetch(versionUrl, {
        headers: {
          'Authorization': `Bearer ${bearerToken}`,
          'Accept': 'application/json',
        },
      });
      if (versionResponse.ok) {
        const versionData = await versionResponse.json();
        result.version = versionData.version || 'Unknown';
      }
    } catch (error) {
      // Version endpoint may not be available, continue without it
    }

    // Step 4: Test API documentation endpoints
    const headers = { 'Authorization': `Bearer ${bearerToken}`, 'Accept': 'application/json' };

    // Test Jamf Pro API documentation
    try {
      const proDocResponse = await fetch(`${serverUrl}/api/doc`, { headers });
      if (proDocResponse.ok) {
        result.apis.pro.available = true;
        result.apis.pro.docUrl = `${serverUrl}/api/doc`;
        result.apis.pro.schemaUrl = `${serverUrl}/api/doc/schema`;
      }
    } catch (proApiError) {
      console.warn('Jamf Pro API docs not available:', proApiError);
    }

    // Test Classic API documentation
    try {
      const classicDocResponse = await fetch(`${serverUrl}/classicapi/doc`, { headers });
      if (classicDocResponse.ok) {
        result.apis.classic.available = true;
        result.apis.classic.docUrl = `${serverUrl}/classicapi/doc`;
        result.apis.classic.schemaUrl = `${serverUrl}/classicapi/doc/schema`;
      }
    } catch (classicApiError) {
      console.warn('Classic API docs not available:', classicApiError);
    }

    // Step 5: Cleanup - invalidate token
    try {
      await fetch(`${serverUrl}/api/v1/auth/invalidate-token`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${bearerToken}` },
      });
    } catch (invalidateError) {
      // Token invalidation failed, but test was successful
    }

    result.success = true;
    res.json(result);

  } catch (error: any) {
    console.error('Jamf test connection failed:', error);
    
    const result = {
      success: false,
      serverUrl: req.body.serverUrl || '',
      version: 'Unknown',
      apis: {
        classic: { available: false, docUrl: '', schemaUrl: '' },
        pro: { available: false, docUrl: '', schemaUrl: '' },
      },
      error: error.message || 'Connection failed',
    };
    
    res.json(result);
  }
});

// Jamf Auth API routes
app.post('/api/auth/token', async (req, res) => {
  try {
    const baseURL = typeof req.body.baseURL === 'string' ? req.body.baseURL : undefined;
    const username = typeof req.body.username === 'string' ? req.body.username : undefined;
    const password = typeof req.body.password === 'string' ? req.body.password : undefined;
    if (!baseURL || !username || !password) return res.status(400).json({ error: 'Missing credentials' });
    await getBearerToken({ baseURL, auth: { username, password } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(401).json({ error: 'Failed to get token', details: typeof err === 'object' && 'message' in err ? (err as any).message : String(err) });
  }
});

app.get('/api/auth/check', async (req, res) => {
  try {
    const baseURL = typeof req.query.baseURL === 'string' ? req.query.baseURL : undefined;
    const username = typeof req.query.username === 'string' ? req.query.username : undefined;
    const password = typeof req.query.password === 'string' ? req.query.password : undefined;
    if (!baseURL || !username || !password) {
      return res.status(400).json({ error: 'Missing credentials' });
    }
    await checkTokenExpiration({ baseURL, auth: { username, password } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(401).json({ error: 'Token check failed', details: typeof err === 'object' && 'message' in err ? (err as any).message : String(err) });
  }
});

app.post('/api/auth/invalidate', async (req, res) => {
  try {
    const baseURL = typeof req.body.baseURL === 'string' ? req.body.baseURL : undefined;
    const username = typeof req.body.username === 'string' ? req.body.username : undefined;
    const password = typeof req.body.password === 'string' ? req.body.password : undefined;
    if (!baseURL || !username || !password) return res.status(400).json({ error: 'Missing credentials' });
    const result = await invalidateToken({ baseURL, auth: { username, password } });
    res.json({ success: result });
  } catch (err: any) {
    res.status(401).json({ error: 'Failed to invalidate token', details: typeof err === 'object' && 'message' in err ? (err as any).message : String(err) });
  }
});

// API endpoint to get backend logs
app.get('/api/logs', (req: Request, res: Response) => {
  try {
    const { level, scope, since, limit } = req.query;
    
    const filters: any = {};
    if (level) filters.level = parseInt(level as string);
    if (scope) filters.scope = scope as string;
    if (since) filters.since = new Date(since as string);
    if (limit) filters.limit = parseInt(limit as string);
    
    // For now, return empty logs until we implement proper log storage
    res.json({ logs: [], stats: { total: 0, errors: 0, warnings: 0 } });
  } catch (error) {
    logger.error(LogScope.SYSTEM, 'Failed to retrieve logs', { error: (error as Error).message });
    res.status(500).json({ error: 'Failed to retrieve logs' });
  }
});

// Remove this conflicting route - it's handled by the proxy routes module

// Start Express server
const PORT = process.env.PORT ? Number(process.env.PORT) : 3001;
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    logger.info(LogScope.SYSTEM, 'Jamf Inspector Backend server started', {
      port: PORT,
      environment: process.env.NODE_ENV || 'development',
      url: `http://localhost:${PORT}`
    });
    console.log(`[jamf-inspector] Backend server running at http://localhost:${PORT}`);
  });
}

export default app;