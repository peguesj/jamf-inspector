import { useState, useEffect, useCallback } from 'react';
import { useJamfConnection } from '../context/JamfContext';

interface ApiEndpoint {
  path: string;
  method: string;
  summary?: string;
  tags?: string[];
  operationId?: string;
}

interface ApiSchema {
  version: string;
  endpointCount: number;
  categories: string[];
  endpoints: ApiEndpoint[];
}

interface SchemaDiscoveryResult {
  success: boolean;
  schemas?: {
    pro?: ApiSchema | null;
    classic?: ApiSchema | null;
  };
  error?: string;
}

interface CategoryEndpoints {
  category: string;
  apiType: string;
  endpoints: ApiEndpoint[];
}

export function useSchemaDiscovery() {
  const { connection } = useJamfConnection();
  const [schemas, setSchemas] = useState<SchemaDiscoveryResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<{ pro: string[]; classic: string[] } | null>(null);

  const discoverSchemas = useCallback(async () => {
    if (!connection.isConnected) {
      setError('No Jamf connection configured');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/schema/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to discover schemas');
      }

      const data: SchemaDiscoveryResult = await response.json();
      setSchemas(data);

      // Extract categories
      if (data.success && data.schemas) {
        setCategories({
          pro: data.schemas.pro?.categories || [],
          classic: data.schemas.classic?.categories || []
        });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Schema discovery failed';
      setError(message);
      console.error('Schema discovery error:', err);
    } finally {
      setLoading(false);
    }
  }, [connection]);

  const fetchCategoryEndpoints = useCallback(async (
    apiType: 'pro' | 'classic',
    category: string
  ): Promise<CategoryEndpoints | null> => {
    try {
      const response = await fetch(`/api/schema/category/${apiType}/${encodeURIComponent(category)}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch category endpoints');
      }

      return await response.json();
    } catch (err) {
      console.error('Failed to fetch category endpoints:', err);
      return null;
    }
  }, []);

  const executeEndpoint = useCallback(async (
    endpoint: string,
    method: string,
    apiType?: 'pro' | 'classic',
    data?: any,
    params?: any
  ) => {
    try {
      const response = await fetch('/api/dynamic/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpoint,
          method,
          apiType,
          data,
          params
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Request failed');
      }

      return await response.json();
    } catch (err) {
      console.error('Failed to execute endpoint:', err);
      throw err;
    }
  }, []);

  const clearCache = useCallback(async () => {
    try {
      const response = await fetch('/api/schema/cache/clear', {
        method: 'POST'
      });

      if (!response.ok) {
        throw new Error('Failed to clear cache');
      }

      // Re-discover schemas after clearing cache
      await discoverSchemas();
    } catch (err) {
      console.error('Failed to clear cache:', err);
    }
  }, [discoverSchemas]);

  // Auto-discover schemas when connection is established
  useEffect(() => {
    if (connection.isConnected && !schemas) {
      discoverSchemas();
    }
  }, [connection.isConnected, schemas, discoverSchemas]);

  return {
    schemas,
    categories,
    loading,
    error,
    discoverSchemas,
    fetchCategoryEndpoints,
    executeEndpoint,
    clearCache
  };
}