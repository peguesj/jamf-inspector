import React, { useState, useEffect } from 'react';
import { Card } from '@heroui/react';
import { motion } from 'framer-motion';

const SwaggerAPIExplorer: React.FC = () => {
  const [swaggerSpec, setSwaggerSpec] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadSwaggerSpec = async () => {
      try {
        setLoading(true);
        setError(null);

        // Try to fetch swagger spec from the server
        const response = await fetch('/api/reference');
        
        if (!response.ok) {
          throw new Error(`Failed to load API reference: ${response.status}`);
        }

        const data = await response.json();
        
        // Convert Postman collection to basic OpenAPI spec if needed
        if (data.info && data.item) {
          // This is a Postman collection, convert to basic OpenAPI
          const openApiSpec = {
            openapi: '3.0.0',
            info: {
              title: data.info.name || 'Jamf Pro API',
              description: data.info.description || 'Jamf Pro API Documentation',
              version: '1.0.0'
            },
            servers: [
              {
                url: window.location.origin,
                description: 'Current server'
              }
            ],
            paths: {} as Record<string, any>
          };

          // Convert Postman items to OpenAPI paths (basic conversion)
          if (data.item && Array.isArray(data.item)) {
            data.item.forEach((item: any) => {
              if (item.request && item.request.url) {
                const path = item.request.url.path ? `/${item.request.url.path.join('/')}` : '/';
                const method = (item.request.method || 'GET').toLowerCase();
                
                if (!(openApiSpec.paths as any)[path]) {
                  (openApiSpec.paths as any)[path] = {};
                }
                
                (openApiSpec.paths as any)[path][method] = {
                  summary: item.name || `${method.toUpperCase()} ${path}`,
                  description: item.request.description || `${method.toUpperCase()} request to ${path}`,
                  responses: {
                    '200': {
                      description: 'Successful response'
                    }
                  }
                };
              }
            });
          }

          setSwaggerSpec(openApiSpec);
        } else {
          // Assume it's already an OpenAPI spec
          setSwaggerSpec(data);
        }
      } catch (err) {
        console.error('Failed to load Swagger spec:', err);
        setError(err instanceof Error ? err.message : 'Failed to load API documentation');
        
        // Fallback to a basic spec
        setSwaggerSpec({
          openapi: '3.0.0',
          info: {
            title: 'Jamf Inspector API',
            description: 'Jamf Inspector API Documentation',
            version: '1.0.0'
          },
          servers: [
            {
              url: window.location.origin,
              description: 'Current server'
            }
          ],
          paths: {
            '/api/health': {
              get: {
                summary: 'Health Check',
                description: 'Check API health and available routes',
                responses: {
                  '200': {
                    description: 'Health status and available routes'
                  }
                }
              }
            },
            '/api/config': {
              get: {
                summary: 'Get Configuration',
                description: 'Get application configuration',
                responses: {
                  '200': {
                    description: 'Application configuration'
                  }
                }
              }
            },
            '/api/jamf/test-connection': {
              post: {
                summary: 'Test Jamf Connection',
                description: 'Test connection to Jamf Pro server',
                requestBody: {
                  required: true,
                  content: {
                    'application/json': {
                      schema: {
                        type: 'object',
                        properties: {
                          serverUrl: { type: 'string' },
                          username: { type: 'string' },
                          password: { type: 'string' }
                        }
                      }
                    }
                  }
                },
                responses: {
                  '200': {
                    description: 'Connection test result'
                  }
                }
              }
            }
          }
        });
      } finally {
        setLoading(false);
      }
    };

    loadSwaggerSpec();
  }, []);

  if (loading) {
    return (
      <Card className="p-6">
        <div className="flex items-center justify-center h-64">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full"
          />
          <span className="ml-3">Loading API Documentation...</span>
        </div>
      </Card>
    );
  }

  if (error && !swaggerSpec) {
    return (
      <Card className="p-6">
        <div className="text-center py-8">
          <div className="text-red-600 mb-4">
            <strong>Error loading API documentation:</strong>
          </div>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="mb-4">
        <h3 className="text-lg font-semibold mb-2">API Explorer</h3>
        {error && (
          <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
            <p className="text-yellow-800 text-sm">
              <strong>Note:</strong> {error}. Using fallback documentation.
            </p>
          </div>
        )}
        <p className="text-gray-600 text-sm">
          API specification viewer. Shows the OpenAPI/Swagger documentation in JSON format.
        </p>
      </div>
      
      <div className="api-spec-viewer">
        <div className="bg-gray-50 rounded-lg p-4">
          <h3 className="text-lg font-semibold mb-3">API Specification</h3>
          <div className="bg-white rounded border p-4 max-h-96 overflow-auto">
            <pre className="text-sm whitespace-pre-wrap">
              {swaggerSpec ? JSON.stringify(swaggerSpec, null, 2) : 'No API specification available'}
            </pre>
          </div>
          <p className="text-sm text-gray-600 mt-2">
            API specification in OpenAPI/Swagger format. For interactive testing, consider using an external Swagger UI tool.
          </p>
        </div>
      </div>
    </Card>
  );
};

export default SwaggerAPIExplorer;