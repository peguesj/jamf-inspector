import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSchemaDiscovery } from '../hooks/useSchemaDiscovery';
import { useJamfConnection } from '../context/JamfContext';
import { 
  ChevronDown, 
  ChevronRight, 
  Server, 
  Database,
  Loader2,
  RefreshCw
} from 'lucide-react';
import { Button } from './ui/button';

interface CategoryGroup {
  name: string;
  apiType: 'pro' | 'classic';
  expanded: boolean;
}

export const DynamicNavigation: React.FC = () => {
  const location = useLocation();
  const { connection } = useJamfConnection();
  const { categories, loading, discoverSchemas, clearCache } = useSchemaDiscovery();
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (connection.isConnected && !categories) {
      discoverSchemas();
    }
  }, [connection.isConnected, categories, discoverSchemas]);

  const toggleGroup = (groupId: string) => {
    setExpandedGroups(prev => {
      const newSet = new Set(prev);
      if (newSet.has(groupId)) {
        newSet.delete(groupId);
      } else {
        newSet.add(groupId);
      }
      return newSet;
    });
  };

  const handleRefresh = async () => {
    await clearCache();
    await discoverSchemas();
  };

  const formatCategoryName = (category: string): string => {
    return category
      .replace(/([A-Z])/g, ' $1')
      .replace(/-/g, ' ')
      .replace(/_/g, ' ')
      .trim()
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  };

  const getCategoryIcon = (category: string): React.ReactNode => {
    const lowerCategory = category.toLowerCase();
    
    if (lowerCategory.includes('computer') || lowerCategory.includes('device')) {
      return <Server className="h-4 w-4" />;
    }
    if (lowerCategory.includes('user') || lowerCategory.includes('account')) {
      return <Database className="h-4 w-4" />;
    }
    
    return <Database className="h-4 w-4" />;
  };

  if (!connection.isConnected) {
    return (
      <div className="p-4 text-sm text-muted-foreground">
        Connect to a Jamf server to see available resources
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-4 flex items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-2 p-2">
      <div className="flex items-center justify-between mb-3 px-2">
        <h3 className="text-sm font-semibold text-muted-foreground">Resources</h3>
        <Button
          size="sm"
          variant="ghost"
          onClick={handleRefresh}
          className="h-6 w-6 p-0"
        >
          <RefreshCw className="h-3 w-3" />
        </Button>
      </div>

      {/* Pro API Categories */}
      {categories?.pro && categories.pro.length > 0 && (
        <div className="space-y-1">
          <div
            className="flex items-center gap-2 px-2 py-1 hover:bg-muted/50 rounded cursor-pointer"
            onClick={() => toggleGroup('pro')}
          >
            {expandedGroups.has('pro') ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )}
            <span className="text-sm font-medium">Pro API</span>
            <span className="text-xs text-muted-foreground ml-auto">
              {categories.pro.length}
            </span>
          </div>
          
          {expandedGroups.has('pro') && (
            <div className="ml-3 space-y-0.5">
              {categories.pro.map(category => {
                const path = `/dynamic/pro/${encodeURIComponent(category)}`;
                const isActive = location.pathname === path;
                
                return (
                  <Link
                    key={`pro-${category}`}
                    to={path}
                    className={`
                      flex items-center gap-2 px-3 py-1.5 rounded text-sm
                      transition-colors hover:bg-muted/50
                      ${isActive ? 'bg-muted font-medium' : ''}
                    `}
                  >
                    {getCategoryIcon(category)}
                    <span>{formatCategoryName(category)}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Classic API Categories */}
      {categories?.classic && categories.classic.length > 0 && (
        <div className="space-y-1">
          <div
            className="flex items-center gap-2 px-2 py-1 hover:bg-muted/50 rounded cursor-pointer"
            onClick={() => toggleGroup('classic')}
          >
            {expandedGroups.has('classic') ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )}
            <span className="text-sm font-medium">Classic API</span>
            <span className="text-xs text-muted-foreground ml-auto">
              {categories.classic.length}
            </span>
          </div>
          
          {expandedGroups.has('classic') && (
            <div className="ml-3 space-y-0.5">
              {categories.classic.map(category => {
                const path = `/dynamic/classic/${encodeURIComponent(category)}`;
                const isActive = location.pathname === path;
                
                return (
                  <Link
                    key={`classic-${category}`}
                    to={path}
                    className={`
                      flex items-center gap-2 px-3 py-1.5 rounded text-sm
                      transition-colors hover:bg-muted/50
                      ${isActive ? 'bg-muted font-medium' : ''}
                    `}
                  >
                    {getCategoryIcon(category)}
                    <span>{formatCategoryName(category)}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      )}

      {(!categories?.pro?.length && !categories?.classic?.length) && (
        <div className="px-2 py-4 text-sm text-muted-foreground text-center">
          No resources discovered
        </div>
      )}
    </div>
  );
};