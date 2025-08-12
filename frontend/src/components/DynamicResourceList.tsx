import React, { useState, useEffect } from 'react';
import { useSchemaDiscovery } from '../hooks/useSchemaDiscovery';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Loader2, RefreshCw, AlertCircle, ChevronRight } from 'lucide-react';
import { Alert, AlertDescription } from './ui/alert';

interface DynamicResourceListProps {
  category: string;
  apiType: 'pro' | 'classic';
  onItemSelect?: (item: any) => void;
}

export const DynamicResourceList: React.FC<DynamicResourceListProps> = ({
  category,
  apiType,
  onItemSelect
}) => {
  const { fetchCategoryEndpoints, executeEndpoint } = useSchemaDiscovery();
  const [endpoints, setEndpoints] = useState<any[]>([]);
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedEndpoint, setSelectedEndpoint] = useState<any | null>(null);

  // Fetch category endpoints on mount
  useEffect(() => {
    const loadEndpoints = async () => {
      const result = await fetchCategoryEndpoints(apiType, category);
      if (result) {
        setEndpoints(result.endpoints);
        // Find the primary LIST endpoint (usually GET without ID parameter)
        const listEndpoint = result.endpoints.find(
          e => e.method === 'GET' && !e.path.includes('{')
        );
        if (listEndpoint) {
          setSelectedEndpoint(listEndpoint);
        }
      }
    };
    loadEndpoints();
  }, [category, apiType, fetchCategoryEndpoints]);

  // Load data when endpoint is selected
  useEffect(() => {
    if (selectedEndpoint) {
      loadData();
    }
  }, [selectedEndpoint]);

  const loadData = async () => {
    if (!selectedEndpoint) return;

    setLoading(true);
    setError(null);

    try {
      const result = await executeEndpoint(
        selectedEndpoint.path,
        selectedEndpoint.method,
        apiType
      );

      if (result.success) {
        // Extract data based on common patterns
        const responseData = result.data;
        let items: any[] = [];

        // Try to find the array of items in the response
        if (Array.isArray(responseData)) {
          items = responseData;
        } else if (typeof responseData === 'object') {
          // Look for common property names that contain arrays
          const possibleKeys = Object.keys(responseData);
          for (const key of possibleKeys) {
            if (Array.isArray(responseData[key])) {
              items = responseData[key];
              break;
            }
          }
        }

        setData(items);
      } else {
        setError(result.error || 'Failed to load data');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const renderItem = (item: any, index: number) => {
    // Try to find a suitable display name
    const displayName = item.name || item.title || item.displayName || 
                       item.id || `Item ${index + 1}`;
    
    // Try to find a description
    const description = item.description || item.summary || null;

    return (
      <div
        key={item.id || index}
        className="flex items-center justify-between p-3 hover:bg-muted/50 rounded-lg cursor-pointer transition-colors"
        onClick={() => onItemSelect?.(item)}
      >
        <div className="flex-1">
          <div className="font-medium">{displayName}</div>
          {description && (
            <div className="text-sm text-muted-foreground mt-1">{description}</div>
          )}
        </div>
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
      </div>
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="capitalize">
            {category.replace(/-/g, ' ')}
          </CardTitle>
          <div className="flex items-center gap-2">
            {endpoints.length > 1 && (
              <select
                className="text-sm border rounded px-2 py-1"
                value={selectedEndpoint?.path || ''}
                onChange={(e) => {
                  const endpoint = endpoints.find(ep => ep.path === e.target.value);
                  setSelectedEndpoint(endpoint);
                }}
              >
                {endpoints.map(ep => (
                  <option key={ep.path} value={ep.path}>
                    {ep.method} {ep.path}
                  </option>
                ))}
              </select>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={loadData}
              disabled={loading || !selectedEndpoint}
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {loading && (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        )}

        {!loading && data.length === 0 && !error && (
          <div className="text-center py-8 text-muted-foreground">
            No items found
          </div>
        )}

        {!loading && data.length > 0 && (
          <div className="space-y-2">
            {data.map((item, index) => renderItem(item, index))}
          </div>
        )}

        {!loading && data.length > 0 && (
          <div className="mt-4 text-sm text-muted-foreground">
            Showing {data.length} items
          </div>
        )}
      </CardContent>
    </Card>
  );
};