import axios from 'axios';
import { logger, LogScope } from './logger.mjs';
import { getValidBearerToken } from '../jamfClient.js';

interface ApiEndpoint {
  path: string;
  method: string;
  summary?: string;
  description?: string;
  tags?: string[];
  parameters?: any[];
  requestBody?: any;
  responses?: any;
  operationId?: string;
}

interface ApiSchema {
  version: string;
  endpoints: ApiEndpoint[];
  categories: Map<string, ApiEndpoint[]>;
  definitions?: any;
  components?: any;
}

interface DiscoveryResult {
  success: boolean;
  classicApi?: ApiSchema;
  proApi?: ApiSchema;
  error?: string;
}

class SchemaDiscoveryService {
  private schemaCache: Map<string, { schema: ApiSchema; timestamp: number }> = new Map();
  private readonly CACHE_DURATION = 3600000; // 1 hour

  async discoverSchemas(serverUrl: string, username: string, password: string): Promise<DiscoveryResult> {
    const cacheKey = `${serverUrl}:${username}`;
    const cached = this.schemaCache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      logger.info(LogScope.JAMF, 'Using cached schema', { serverUrl });
      return {
        success: true,
        proApi: cached.schema,
        classicApi: undefined // TODO: Add classic API support
      };
    }

    try {
      // Get bearer token for authentication
      const token = await getValidBearerToken({ 
        baseURL: serverUrl, 
        auth: { username, password } 
      });

      const headers = {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json'
      };

      // Fetch Pro API schema
      const proSchema = await this.fetchProApiSchema(serverUrl, headers);
      
      // Fetch Classic API schema (if available)
      const classicSchema = await this.fetchClassicApiSchema(serverUrl, headers);

      // Cache the results
      if (proSchema) {
        this.schemaCache.set(cacheKey, { 
          schema: proSchema, 
          timestamp: Date.now() 
        });
      }

      return {
        success: true,
        proApi: proSchema,
        classicApi: classicSchema
      };

    } catch (error) {
      logger.error(LogScope.JAMF, 'Schema discovery failed', { 
        error: (error as Error).message,
        serverUrl 
      });
      
      return {
        success: false,
        error: (error as Error).message
      };
    }
  }

  private async fetchProApiSchema(serverUrl: string, headers: any): Promise<ApiSchema | undefined> {
    try {
      const schemaUrl = `${serverUrl}/api/doc`;
      logger.info(LogScope.JAMF, 'Fetching Pro API schema', { schemaUrl });
      
      const response = await axios.get(schemaUrl, { headers });
      
      if (response.data) {
        return this.parseOpenApiSchema(response.data, 'pro');
      }
    } catch (error) {
      logger.warn(LogScope.JAMF, 'Pro API schema not available', { 
        error: (error as Error).message 
      });
    }
    
    return undefined;
  }

  private async fetchClassicApiSchema(serverUrl: string, headers: any): Promise<ApiSchema | undefined> {
    try {
      const schemaUrl = `${serverUrl}/classicapi/doc`;
      logger.info(LogScope.JAMF, 'Fetching Classic API schema', { schemaUrl });
      
      const response = await axios.get(schemaUrl, { headers });
      
      if (response.data) {
        return this.parseOpenApiSchema(response.data, 'classic');
      }
    } catch (error) {
      logger.warn(LogScope.JAMF, 'Classic API schema not available', { 
        error: (error as Error).message 
      });
    }
    
    return undefined;
  }

  private parseOpenApiSchema(schema: any, apiType: 'pro' | 'classic'): ApiSchema {
    const endpoints: ApiEndpoint[] = [];
    const categories = new Map<string, ApiEndpoint[]>();

    // Parse OpenAPI 3.0 format
    if (schema.openapi && schema.paths) {
      for (const [path, pathItem] of Object.entries(schema.paths as any)) {
        for (const [method, operation] of Object.entries(pathItem as any)) {
          if (['get', 'post', 'put', 'patch', 'delete'].includes(method.toLowerCase())) {
            const endpoint: ApiEndpoint = {
              path,
              method: method.toUpperCase(),
              summary: operation.summary,
              description: operation.description,
              tags: operation.tags || [],
              parameters: operation.parameters,
              requestBody: operation.requestBody,
              responses: operation.responses,
              operationId: operation.operationId
            };

            endpoints.push(endpoint);

            // Group by tags (categories)
            if (operation.tags && operation.tags.length > 0) {
              for (const tag of operation.tags) {
                if (!categories.has(tag)) {
                  categories.set(tag, []);
                }
                categories.get(tag)!.push(endpoint);
              }
            } else {
              // No tags, add to "Uncategorized"
              if (!categories.has('Uncategorized')) {
                categories.set('Uncategorized', []);
              }
              categories.get('Uncategorized')!.push(endpoint);
            }
          }
        }
      }
    }
    
    // Parse Swagger 2.0 format (Classic API might use this)
    else if (schema.swagger && schema.paths) {
      for (const [path, pathItem] of Object.entries(schema.paths as any)) {
        for (const [method, operation] of Object.entries(pathItem as any)) {
          if (['get', 'post', 'put', 'patch', 'delete'].includes(method.toLowerCase())) {
            const endpoint: ApiEndpoint = {
              path,
              method: method.toUpperCase(),
              summary: operation.summary,
              description: operation.description,
              tags: operation.tags || [],
              parameters: operation.parameters,
              responses: operation.responses,
              operationId: operation.operationId
            };

            endpoints.push(endpoint);

            // Group by tags
            if (operation.tags && operation.tags.length > 0) {
              for (const tag of operation.tags) {
                if (!categories.has(tag)) {
                  categories.set(tag, []);
                }
                categories.get(tag)!.push(endpoint);
              }
            }
          }
        }
      }
    }

    logger.info(LogScope.JAMF, `Parsed ${apiType} API schema`, {
      endpoints: endpoints.length,
      categories: Array.from(categories.keys())
    });

    return {
      version: schema.info?.version || 'unknown',
      endpoints,
      categories,
      definitions: schema.definitions,
      components: schema.components
    };
  }

  getEndpointsByCategory(schema: ApiSchema, category: string): ApiEndpoint[] {
    return schema.categories.get(category) || [];
  }

  getAllCategories(schema: ApiSchema): string[] {
    return Array.from(schema.categories.keys());
  }

  findEndpoint(schema: ApiSchema, path: string, method: string): ApiEndpoint | undefined {
    return schema.endpoints.find(e => 
      e.path === path && e.method.toUpperCase() === method.toUpperCase()
    );
  }

  clearCache(): void {
    this.schemaCache.clear();
    logger.info(LogScope.JAMF, 'Schema cache cleared');
  }
}

export const schemaDiscovery = new SchemaDiscoveryService();
export type { ApiEndpoint, ApiSchema, DiscoveryResult };