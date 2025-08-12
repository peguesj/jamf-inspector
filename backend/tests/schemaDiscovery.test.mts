import { describe, it, expect, beforeEach } from 'vitest';
import { schemaDiscovery } from '../services/schemaDiscovery.mjs';

describe('Schema Discovery Service', () => {
  beforeEach(() => {
    // Clear cache before each test
    schemaDiscovery.clearCache();
  });

  describe('parseOpenApiSchema', () => {
    it('should parse OpenAPI 3.0 schema correctly', () => {
      const mockSchema = {
        openapi: '3.0.0',
        info: { version: '1.0.0' },
        paths: {
          '/api/v1/computers': {
            get: {
              summary: 'Get all computers',
              tags: ['Computers'],
              operationId: 'getComputers'
            }
          },
          '/api/v1/computers/{id}': {
            get: {
              summary: 'Get computer by ID',
              tags: ['Computers'],
              operationId: 'getComputerById'
            }
          }
        }
      };

      const result = (schemaDiscovery as any).parseOpenApiSchema(mockSchema, 'pro');
      
      expect(result.version).toBe('1.0.0');
      expect(result.endpoints).toHaveLength(2);
      expect(result.categories.has('Computers')).toBe(true);
      expect(result.categories.get('Computers')).toHaveLength(2);
    });

    it('should handle endpoints without tags', () => {
      const mockSchema = {
        openapi: '3.0.0',
        info: { version: '1.0.0' },
        paths: {
          '/api/v1/status': {
            get: {
              summary: 'Get status',
              operationId: 'getStatus'
            }
          }
        }
      };

      const result = (schemaDiscovery as any).parseOpenApiSchema(mockSchema, 'pro');
      
      expect(result.categories.has('Uncategorized')).toBe(true);
      expect(result.categories.get('Uncategorized')).toHaveLength(1);
    });
  });

  describe('findEndpoint', () => {
    it('should find endpoint by path and method', () => {
      const mockSchema = {
        version: '1.0.0',
        endpoints: [
          {
            path: '/api/v1/computers',
            method: 'GET',
            summary: 'Get computers'
          },
          {
            path: '/api/v1/computers',
            method: 'POST',
            summary: 'Create computer'
          }
        ],
        categories: new Map()
      };

      const endpoint = schemaDiscovery.findEndpoint(mockSchema, '/api/v1/computers', 'GET');
      expect(endpoint).toBeDefined();
      expect(endpoint?.summary).toBe('Get computers');

      const postEndpoint = schemaDiscovery.findEndpoint(mockSchema, '/api/v1/computers', 'POST');
      expect(postEndpoint).toBeDefined();
      expect(postEndpoint?.summary).toBe('Create computer');
    });

    it('should return undefined for non-existent endpoint', () => {
      const mockSchema = {
        version: '1.0.0',
        endpoints: [],
        categories: new Map()
      };

      const endpoint = schemaDiscovery.findEndpoint(mockSchema, '/api/v1/nonexistent', 'GET');
      expect(endpoint).toBeUndefined();
    });
  });

  describe('getAllCategories', () => {
    it('should return all category names', () => {
      const mockSchema = {
        version: '1.0.0',
        endpoints: [],
        categories: new Map([
          ['Computers', []],
          ['Users', []],
          ['Policies', []]
        ])
      };

      const categories = schemaDiscovery.getAllCategories(mockSchema);
      expect(categories).toEqual(['Computers', 'Users', 'Policies']);
    });
  });

  describe('getEndpointsByCategory', () => {
    it('should return endpoints for a specific category', () => {
      const computerEndpoints = [
        { path: '/api/v1/computers', method: 'GET', summary: 'Get computers' }
      ];
      
      const mockSchema = {
        version: '1.0.0',
        endpoints: computerEndpoints,
        categories: new Map([
          ['Computers', computerEndpoints],
          ['Users', []]
        ])
      };

      const endpoints = schemaDiscovery.getEndpointsByCategory(mockSchema, 'Computers');
      expect(endpoints).toHaveLength(1);
      expect(endpoints[0].summary).toBe('Get computers');

      const userEndpoints = schemaDiscovery.getEndpointsByCategory(mockSchema, 'Users');
      expect(userEndpoints).toHaveLength(0);
    });
  });
});

describe('Dynamic Proxy Service', () => {
  // These would be integration tests that require a running Jamf server
  // For now, we'll focus on unit tests for the parsing logic
  
  it('should validate request format', async () => {
    const { dynamicProxy } = await import('../services/dynamicProxy.mjs');
    
    const validation = await dynamicProxy.validateRequest({
      endpoint: '/api/v1/computers',
      method: 'GET'
    });
    
    expect(validation.valid).toBe(true);
    expect(validation.errors).toHaveLength(0);
  });

  it('should reject invalid requests', async () => {
    const { dynamicProxy } = await import('../services/dynamicProxy.mjs');
    
    const validation = await dynamicProxy.validateRequest({
      endpoint: '',
      method: 'INVALID'
    });
    
    expect(validation.valid).toBe(false);
    expect(validation.errors.length).toBeGreaterThan(0);
  });
});