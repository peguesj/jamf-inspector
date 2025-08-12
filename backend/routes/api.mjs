/**
 * API Routes
 * Main API endpoints for the application
 */

import { Router } from 'express';
import { logger, LogScope } from '../services/logger.mjs';

const router = Router();

/**
 * Get server info
 */
router.get('/server-info', (req, res) => {
  res.json({
    server: 'Jamf Inspector API',
    version: '1.0.0',
    lastUpdated: new Date().toISOString()
  });
});

/**
 * Auth token endpoint
 */
router.post('/auth/token', async (req, res) => {
  const { baseURL, username, password } = req.body;
  
  logger.debug(LogScope.AUTH, 'Token request received', { baseURL, username });
  
  // For now, we'll use Basic auth directly
  // In production, this would manage Bearer tokens
  res.json({ 
    success: true,
    message: 'Using Basic authentication'
  });
});

/**
 * Check auth status
 */
router.get('/auth/check', (req, res) => {
  const { baseURL, username } = req.query;
  
  // Simple check for now
  const isValid = !!(baseURL && username);
  
  res.json({ 
    success: isValid,
    authenticated: isValid
  });
});

/**
 * Invalidate token
 */
router.post('/auth/invalidate', (req, res) => {
  logger.debug(LogScope.AUTH, 'Token invalidation requested');
  res.json({ success: true });
});

export default router;