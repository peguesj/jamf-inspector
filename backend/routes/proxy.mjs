/**
 * Proxy Routes for Jamf API
 * Handles CORS and authentication for frontend requests
 */

import { Router } from 'express';
import axios from 'axios';
import { logger, LogScope } from '../services/logger.mjs';

const router = Router();

/**
 * Generic proxy endpoint for Jamf API requests
 * Handles authentication and CORS issues
 */
router.post('/', async (req, res) => {
  // Support both naming conventions
  const baseUrl = req.body.baseUrl || req.body.baseURL;
  const endpoint = req.body.endpoint || req.body.path;
  const { username, password, method = 'GET', body, headers = {} } = req.body;
  
  if (!baseUrl || !username || !password || !endpoint) {
    return res.status(400).json({ 
      error: 'Missing required parameters',
      required: ['baseUrl/baseURL', 'username', 'password', 'endpoint/path']
    });
  }

  try {
    const url = `${baseUrl}${endpoint}`;
    const authHeader = `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`;
    
    logger.debug(LogScope.JAMF, `Proxying ${method} request to ${url}`);
    
    const response = await axios({
      method,
      url,
      headers: {
        'Authorization': authHeader,
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      data: body,
      validateStatus: () => true // Don't throw on non-2xx status
    });

    // Log detailed error info for debugging
    if (response.status >= 400) {
      logger.error(LogScope.JAMF, 'Jamf API error', {
        status: response.status,
        statusText: response.statusText,
        data: response.data,
        jamfError: response.data
      });
      
      return res.status(response.status).json({
        error: `Jamf API error: ${response.statusText}`,
        status: response.status,
        jamfError: response.data
      });
    }

    logger.debug(LogScope.JAMF, 'Proxy request successful', { 
      status: response.status 
    });
    
    // Return in JamfProxyResponse format
    res.json({
      data: response.data,
      status: response.status,
      headers: response.headers
    });
  } catch (error) {
    logger.error(LogScope.JAMF, 'Proxy request failed', { 
      error: error.message,
      stack: error.stack
    });
    
    res.status(500).json({ 
      error: 'Proxy request failed',
      message: error.message
    });
  }
});

/**
 * Test connection endpoint
 */
router.post('/test', async (req, res) => {
  const { baseUrl, username, password } = req.body;
  
  try {
    const authHeader = `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`;
    
    // Try to get auth token endpoint first
    const response = await axios.get(`${baseUrl}/api/v1/auth`, {
      headers: {
        'Authorization': authHeader,
        'Accept': 'application/json'
      },
      validateStatus: () => true
    });
    
    if (response.status === 200) {
      res.json({ 
        success: true,
        message: 'Connection successful',
        server: baseUrl
      });
    } else {
      res.status(response.status).json({
        success: false,
        error: `Authentication failed: ${response.statusText}`,
        status: response.status
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

export default router;