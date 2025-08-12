import axios, { AxiosRequestConfig } from 'axios';
import { logger, LogScope } from './logger.mjs';
import { getValidBearerToken } from '../jamfClient.js';
import { schemaDiscovery, ApiEndpoint } from './schemaDiscovery.mjs';
import { loadConfig } from '../../config/index.js';

interface DynamicProxyRequest {
  endpoint: string;
  method: string;
  apiType?: 'pro' | 'classic';
  data?: any;
  params?: any;
  serverUrl?: string;
  username?: string;
  password?: string;
}

interface DynamicProxyResponse {
  success: boolean;
  data?: any;
  error?: string;
  status?: number;
  headers?: any;
}

class DynamicProxyService {
  
  async executeRequest(request: DynamicProxyRequest): Promise<DynamicProxyResponse> {
    try {
      // Get config if not provided
      const { config } = loadConfig();
      const serverUrl = request.serverUrl || config.jamf?.apiUrl;
      const username = request.username || config.jamf?.username;
      const password = request.password || config.jamf?.password;
      
      if (!serverUrl || !username || !password) {
        return {
          success: false,
          error: 'Missing Jamf configuration'
        };
      }
      
      // Discover schemas to validate endpoint
      const schemas = await schemaDiscovery.discoverSchemas(serverUrl, username, password);
      
      if (!schemas.success) {
        return {
          success: false,
          error: 'Failed to discover API schemas'
        };
      }
      
      // Determine API type from endpoint path if not specified
      const apiType = request.apiType || this.detectApiType(request.endpoint);
      const schema = apiType === 'pro' ? schemas.proApi : schemas.classicApi;
      
      if (!schema) {
        return {
          success: false,
          error: `${apiType} API schema not available`
        };
      }
      
      // Validate endpoint exists in schema
      const endpointDef = this.findEndpointInSchema(schema, request.endpoint, request.method);
      
      if (!endpointDef) {
        logger.warn(LogScope.JAMF, 'Endpoint not found in schema, proceeding anyway', {
          endpoint: request.endpoint,
          method: request.method
        });
      }
      
      // Build the full URL
      const fullUrl = `${serverUrl}${request.endpoint}`;
      
      // Get authentication token
      const token = await getValidBearerToken({
        baseURL: serverUrl,
        auth: { username, password }
      });
      
      // Prepare request config
      const axiosConfig: AxiosRequestConfig = {
        method: request.method as any,
        url: fullUrl,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        params: request.params,
        data: request.data
      };
      
      logger.info(LogScope.JAMF, 'Executing dynamic proxy request', {
        url: fullUrl,
        method: request.method,
        hasData: !!request.data,
        hasParams: !!request.params
      });
      
      // Execute the request
      const response = await axios(axiosConfig);
      
      return {
        success: true,
        data: response.data,
        status: response.status,
        headers: response.headers
      };
      
    } catch (error: any) {
      logger.error(LogScope.JAMF, 'Dynamic proxy request failed', {
        error: error.message,
        endpoint: request.endpoint,
        method: request.method
      });
      
      // Handle Axios errors
      if (error.response) {
        return {
          success: false,
          error: error.response.data?.message || error.message,
          status: error.response.status,
          data: error.response.data
        };
      }
      
      return {
        success: false,
        error: error.message || 'Request failed'
      };
    }
  }
  
  private detectApiType(endpoint: string): 'pro' | 'classic' {
    // Pro API endpoints start with /api/
    if (endpoint.startsWith('/api/')) {
      return 'pro';
    }
    // Classic API endpoints start with /JSSResource/
    if (endpoint.startsWith('/JSSResource/')) {
      return 'classic';
    }
    // Default to pro for newer endpoints
    return 'pro';
  }
  
  private findEndpointInSchema(schema: any, path: string, method: string): ApiEndpoint | undefined {
    return schemaDiscovery.findEndpoint(schema, path, method);
  }
  
  async validateRequest(request: DynamicProxyRequest): Promise<{ valid: boolean; errors: string[] }> {
    const errors: string[] = [];
    
    // Validate required fields
    if (!request.endpoint) {
      errors.push('Endpoint is required');
    }
    
    if (!request.method) {
      errors.push('Method is required');
    }
    
    // Validate method
    const validMethods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
    if (request.method && !validMethods.includes(request.method.toUpperCase())) {
      errors.push(`Invalid method: ${request.method}`);
    }
    
    // Validate endpoint format
    if (request.endpoint && !request.endpoint.startsWith('/')) {
      errors.push('Endpoint must start with /');
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  }
  
  async getAvailableEndpoints(apiType?: 'pro' | 'classic'): Promise<any> {
    const { config } = loadConfig();
    
    if (!config.jamf?.apiUrl || !config.jamf?.username || !config.jamf?.password) {
      throw new Error('Jamf connection not configured');
    }
    
    const schemas = await schemaDiscovery.discoverSchemas(
      config.jamf.apiUrl,
      config.jamf.username,
      config.jamf.password
    );
    
    if (!schemas.success) {
      throw new Error('Failed to discover schemas');
    }
    
    const result: any = {};
    
    if (!apiType || apiType === 'pro') {
      if (schemas.proApi) {
        result.pro = {
          categories: schemaDiscovery.getAllCategories(schemas.proApi),
          endpoints: schemas.proApi.endpoints.map(e => ({
            path: e.path,
            method: e.method,
            summary: e.summary,
            tags: e.tags
          }))
        };
      }
    }
    
    if (!apiType || apiType === 'classic') {
      if (schemas.classicApi) {
        result.classic = {
          categories: schemaDiscovery.getAllCategories(schemas.classicApi),
          endpoints: schemas.classicApi.endpoints.map(e => ({
            path: e.path,
            method: e.method,
            summary: e.summary,
            tags: e.tags
          }))
        };
      }
    }
    
    return result;
  }
}

export const dynamicProxy = new DynamicProxyService();
export type { DynamicProxyRequest, DynamicProxyResponse };