import express from 'express';
import { dynamicProxy } from '../services/dynamicProxy.mjs';
import { logger, LogScope } from '../services/logger.mjs';

const router = express.Router();

// Execute dynamic API request
router.post('/execute', async (req, res) => {
  try {
    const { endpoint, method, apiType, data, params } = req.body;
    
    // Validate request
    const validation = await dynamicProxy.validateRequest({
      endpoint,
      method,
      apiType,
      data,
      params
    });
    
    if (!validation.valid) {
      return res.status(400).json({
        error: 'Invalid request',
        errors: validation.errors
      });
    }
    
    // Execute the request
    const result = await dynamicProxy.executeRequest({
      endpoint,
      method,
      apiType,
      data,
      params
    });
    
    if (!result.success) {
      return res.status(result.status || 500).json({
        error: result.error,
        data: result.data
      });
    }
    
    res.json(result);
    
  } catch (error) {
    logger.error(LogScope.JAMF, 'Dynamic proxy execution failed', {
      error: (error as Error).message
    });
    res.status(500).json({
      error: 'Failed to execute request'
    });
  }
});

// Get available endpoints
router.get('/endpoints', async (req, res) => {
  try {
    const { apiType } = req.query;
    
    const endpoints = await dynamicProxy.getAvailableEndpoints(
      apiType as 'pro' | 'classic' | undefined
    );
    
    res.json(endpoints);
    
  } catch (error) {
    logger.error(LogScope.JAMF, 'Failed to get endpoints', {
      error: (error as Error).message
    });
    res.status(500).json({
      error: 'Failed to retrieve endpoints'
    });
  }
});

// Validate a request without executing it
router.post('/validate', async (req, res) => {
  try {
    const validation = await dynamicProxy.validateRequest(req.body);
    res.json(validation);
  } catch (error) {
    logger.error(LogScope.JAMF, 'Validation failed', {
      error: (error as Error).message
    });
    res.status(500).json({
      error: 'Failed to validate request'
    });
  }
});

export default router;