import express from 'express';
import { schemaDiscovery } from '../services/schemaDiscovery.mjs';
import { logger, LogScope } from '../services/logger.mjs';
import { loadConfig } from '../../config/index.js';

const router = express.Router();

// Discover available schemas from Jamf server
router.post('/discover', async (req, res) => {
  try {
    const { serverUrl, username, password } = req.body;
    
    // Use saved config if not provided
    const { config } = loadConfig();
    const url = serverUrl || config.jamf?.apiUrl;
    const user = username || config.jamf?.username;
    const pass = password || config.jamf?.password;
    
    if (!url || !user || !pass) {
      return res.status(400).json({ 
        error: 'Missing required fields: serverUrl, username, password' 
      });
    }
    
    logger.info(LogScope.JAMF, 'Starting schema discovery', { serverUrl: url });
    
    const result = await schemaDiscovery.discoverSchemas(url, user, pass);
    
    if (!result.success) {
      return res.status(500).json({ 
        error: result.error || 'Schema discovery failed' 
      });
    }
    
    // Transform the result for frontend consumption
    const response = {
      success: true,
      schemas: {
        pro: result.proApi ? {
          version: result.proApi.version,
          endpointCount: result.proApi.endpoints.length,
          categories: schemaDiscovery.getAllCategories(result.proApi),
          endpoints: result.proApi.endpoints.map(e => ({
            path: e.path,
            method: e.method,
            summary: e.summary,
            tags: e.tags,
            operationId: e.operationId
          }))
        } : null,
        classic: result.classicApi ? {
          version: result.classicApi.version,
          endpointCount: result.classicApi.endpoints.length,
          categories: schemaDiscovery.getAllCategories(result.classicApi),
          endpoints: result.classicApi.endpoints.map(e => ({
            path: e.path,
            method: e.method,
            summary: e.summary,
            tags: e.tags,
            operationId: e.operationId
          }))
        } : null
      }
    };
    
    res.json(response);
  } catch (error) {
    logger.error(LogScope.JAMF, 'Schema discovery endpoint failed', { 
      error: (error as Error).message 
    });
    res.status(500).json({ 
      error: 'Failed to discover schemas' 
    });
  }
});

// Get endpoints by category
router.get('/category/:apiType/:category', async (req, res) => {
  try {
    const { apiType, category } = req.params;
    const { config } = loadConfig();
    
    if (!config.jamf?.apiUrl || !config.jamf?.username || !config.jamf?.password) {
      return res.status(400).json({ 
        error: 'Jamf connection not configured' 
      });
    }
    
    const result = await schemaDiscovery.discoverSchemas(
      config.jamf.apiUrl,
      config.jamf.username,
      config.jamf.password
    );
    
    if (!result.success) {
      return res.status(500).json({ 
        error: result.error || 'Schema discovery failed' 
      });
    }
    
    const schema = apiType === 'pro' ? result.proApi : result.classicApi;
    
    if (!schema) {
      return res.status(404).json({ 
        error: `${apiType} API schema not available` 
      });
    }
    
    const endpoints = schemaDiscovery.getEndpointsByCategory(schema, category);
    
    res.json({
      category,
      apiType,
      endpoints: endpoints.map(e => ({
        path: e.path,
        method: e.method,
        summary: e.summary,
        description: e.description,
        parameters: e.parameters,
        operationId: e.operationId
      }))
    });
  } catch (error) {
    logger.error(LogScope.JAMF, 'Category endpoints fetch failed', { 
      error: (error as Error).message 
    });
    res.status(500).json({ 
      error: 'Failed to fetch category endpoints' 
    });
  }
});

// Get all available categories
router.get('/categories', async (req, res) => {
  try {
    const { config } = loadConfig();
    
    if (!config.jamf?.apiUrl || !config.jamf?.username || !config.jamf?.password) {
      return res.status(400).json({ 
        error: 'Jamf connection not configured' 
      });
    }
    
    const result = await schemaDiscovery.discoverSchemas(
      config.jamf.apiUrl,
      config.jamf.username,
      config.jamf.password
    );
    
    if (!result.success) {
      return res.status(500).json({ 
        error: result.error || 'Schema discovery failed' 
      });
    }
    
    const categories = {
      pro: result.proApi ? schemaDiscovery.getAllCategories(result.proApi) : [],
      classic: result.classicApi ? schemaDiscovery.getAllCategories(result.classicApi) : []
    };
    
    res.json(categories);
  } catch (error) {
    logger.error(LogScope.JAMF, 'Categories fetch failed', { 
      error: (error as Error).message 
    });
    res.status(500).json({ 
      error: 'Failed to fetch categories' 
    });
  }
});

// Clear schema cache
router.post('/cache/clear', (req, res) => {
  try {
    schemaDiscovery.clearCache();
    res.json({ success: true, message: 'Schema cache cleared' });
  } catch (error) {
    logger.error(LogScope.JAMF, 'Cache clear failed', { 
      error: (error as Error).message 
    });
    res.status(500).json({ 
      error: 'Failed to clear cache' 
    });
  }
});

export default router;