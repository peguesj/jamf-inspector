import React, { useState, useEffect } from 'react';
import { useSchemaDiscovery } from '../hooks/useSchemaDiscovery';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Loader2, ArrowLeft, Edit, Save, X } from 'lucide-react';
import { Alert, AlertDescription } from './ui/alert';

interface DynamicResourceDetailProps {
  category: string;
  apiType: 'pro' | 'classic';
  resourceId: string | number;
  onBack?: () => void;
}

export const DynamicResourceDetail: React.FC<DynamicResourceDetailProps> = ({
  category,
  apiType,
  resourceId,
  onBack
}) => {
  const { fetchCategoryEndpoints, executeEndpoint } = useSchemaDiscovery();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [editedData, setEditedData] = useState<any>(null);
  const [detailEndpoint, setDetailEndpoint] = useState<any | null>(null);

  // Fetch the detail endpoint
  useEffect(() => {
    const loadEndpoints = async () => {
      const result = await fetchCategoryEndpoints(apiType, category);
      if (result) {
        // Find the detail endpoint (usually GET with ID parameter)
        const endpoint = result.endpoints.find(
          e => e.method === 'GET' && e.path.includes('{')
        );
        if (endpoint) {
          setDetailEndpoint(endpoint);
        }
      }
    };
    loadEndpoints();
  }, [category, apiType, fetchCategoryEndpoints]);

  // Load data when endpoint is available
  useEffect(() => {
    if (detailEndpoint) {
      loadData();
    }
  }, [detailEndpoint, resourceId]);

  const loadData = async () => {
    if (!detailEndpoint) return;

    setLoading(true);
    setError(null);

    try {
      // Replace path parameters with actual values
      const path = detailEndpoint.path.replace(/\{[^}]+\}/g, resourceId.toString());
      
      const result = await executeEndpoint(
        path,
        'GET',
        apiType
      );

      if (result.success) {
        setData(result.data);
        setEditedData(result.data);
      } else {
        setError(result.error || 'Failed to load details');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load details');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!detailEndpoint || !editedData) return;

    setLoading(true);
    setError(null);

    try {
      // Find the update endpoint (usually PUT or PATCH)
      const result = await fetchCategoryEndpoints(apiType, category);
      if (!result) {
        throw new Error('Failed to fetch endpoints');
      }

      const updateEndpoint = result.endpoints.find(
        e => (e.method === 'PUT' || e.method === 'PATCH') && e.path.includes('{')
      );

      if (!updateEndpoint) {
        throw new Error('Update endpoint not found');
      }

      const path = updateEndpoint.path.replace(/\{[^}]+\}/g, resourceId.toString());
      
      const response = await executeEndpoint(
        path,
        updateEndpoint.method,
        apiType,
        editedData
      );

      if (response.success) {
        setData(editedData);
        setEditing(false);
      } else {
        setError(response.error || 'Failed to save changes');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save changes');
    } finally {
      setLoading(false);
    }
  };

  const renderValue = (value: any, key: string): React.ReactNode => {
    if (value === null || value === undefined) {
      return <span className="text-muted-foreground">-</span>;
    }

    if (typeof value === 'boolean') {
      return (
        <span className={`px-2 py-1 rounded text-xs font-medium ${
          value ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
        }`}>
          {value ? 'Yes' : 'No'}
        </span>
      );
    }

    if (typeof value === 'object') {
      if (Array.isArray(value)) {
        return (
          <div className="space-y-1">
            {value.map((item, index) => (
              <div key={index} className="pl-4 border-l-2 border-muted">
                {typeof item === 'object' ? JSON.stringify(item, null, 2) : item}
              </div>
            ))}
          </div>
        );
      }
      return (
        <pre className="text-xs bg-muted p-2 rounded overflow-auto">
          {JSON.stringify(value, null, 2)}
        </pre>
      );
    }

    if (editing) {
      return (
        <input
          type="text"
          value={editedData[key] || ''}
          onChange={(e) => setEditedData({ ...editedData, [key]: e.target.value })}
          className="w-full px-2 py-1 border rounded"
        />
      );
    }

    return <span>{String(value)}</span>;
  };

  const renderField = (key: string, value: any) => {
    // Skip internal fields
    if (key.startsWith('_') || key === 'href') return null;

    const label = key
      .replace(/([A-Z])/g, ' $1')
      .replace(/_/g, ' ')
      .replace(/^./, str => str.toUpperCase())
      .trim();

    return (
      <div key={key} className="grid grid-cols-3 gap-4 py-2 border-b last:border-0">
        <div className="font-medium text-sm text-muted-foreground">{label}</div>
        <div className="col-span-2">{renderValue(value, key)}</div>
      </div>
    );
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {onBack && (
              <Button
                size="sm"
                variant="ghost"
                onClick={onBack}
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
            )}
            <CardTitle>
              {data?.name || data?.title || data?.displayName || `Resource ${resourceId}`}
            </CardTitle>
          </div>
          <div className="flex items-center gap-2">
            {!editing ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setEditing(true)}
              >
                <Edit className="h-4 w-4 mr-1" />
                Edit
              </Button>
            ) : (
              <>
                <Button
                  size="sm"
                  variant="default"
                  onClick={handleSave}
                  disabled={loading}
                >
                  <Save className="h-4 w-4 mr-1" />
                  Save
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setEditing(false);
                    setEditedData(data);
                  }}
                  disabled={loading}
                >
                  <X className="h-4 w-4 mr-1" />
                  Cancel
                </Button>
              </>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {data && (
          <div className="space-y-1">
            {Object.entries(editing ? editedData : data).map(([key, value]) => 
              renderField(key, value)
            )}
          </div>
        )}

        {!data && !error && (
          <div className="text-center py-8 text-muted-foreground">
            No data available
          </div>
        )}
      </CardContent>
    </Card>
  );
};