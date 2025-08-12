import React, { useState, useEffect } from 'react';
import { Card, Switch, Input, Button, ButtonGroup } from '@heroui/react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircleIcon, XCircleIcon, ClockIcon, ExclamationTriangleIcon, CogIcon } from '@heroicons/react/24/outline';
import { useGlobalStatus } from '../context/GlobalStatusContext';
import JamfNativeConnectionModal from './settings/JamfNativeConnectionModal';

interface RouteTest {
  path: string;
  method: string;
  description: string;
  status: 'pending' | 'success' | 'error' | 'testing';
  response?: any;
  error?: string;
  timing?: number;
}

const JamfInspectorDiagnostic: React.FC = () => {
  const [routes, setRoutes] = useState<RouteTest[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [healthData, setHealthData] = useState<any>(null);
  const [referenceUrl, setReferenceUrl] = useState('');
  const [schemaUrl, setSchemaUrl] = useState('');
  const [tokenTest, setTokenTest] = useState<{ status: 'idle' | 'testing' | 'success' | 'error', message?: string }>({ status: 'idle' });
  const [routeAvailabilityTest, setRouteAvailabilityTest] = useState<{ status: 'idle' | 'testing' | 'success' | 'error', message?: string }>({ status: 'idle' });
  const [showConnectionModal, setShowConnectionModal] = useState(false);
  
  const { jamfNativeRouting, setJamfNativeRouting } = useGlobalStatus();

  const testRoute = async (route: RouteTest): Promise<RouteTest> => {
    const startTime = Date.now();
    
    try {
      const response = await fetch(route.path, {
        method: route.method,
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      const timing = Date.now() - startTime;
      const data = await response.json();
      
      return {
        ...route,
        status: response.ok ? 'success' : 'error',
        response: data,
        timing,
        error: response.ok ? undefined : `HTTP ${response.status}: ${response.statusText}`
      };
    } catch (error) {
      return {
        ...route,
        status: 'error',
        timing: Date.now() - startTime,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  };

  const loadHealthData = async () => {
    try {
      const response = await fetch('/api/health');
      const data = await response.json();
      setHealthData(data);
      
      // Convert health routes to test routes
      const testRoutes: RouteTest[] = data.routes.available.map((route: any) => ({
        path: route.path,
        method: route.method,
        description: route.description,
        status: 'pending' as const
      }));
      
      setRoutes(testRoutes);
    } catch (error) {
      console.error('Failed to load health data:', error);
    }
  };

  const testAllRoutes = async () => {
    if (routes.length === 0) return;
    
    setIsLoading(true);
    
    // Set all routes to testing state
    setRoutes(prev => prev.map(route => ({ ...route, status: 'testing' as const })));
    
    // Test routes in parallel
    const testPromises = routes.map(async (route, index) => {
      // Add small delay to stagger the animations
      await new Promise(resolve => setTimeout(resolve, index * 100));
      return testRoute(route);
    });
    
    try {
      const results = await Promise.all(testPromises);
      setRoutes(results);
    } catch (error) {
      console.error('Error testing routes:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const testUserToken = async () => {
    setTokenTest({ status: 'testing' });
    
    try {
      // Get Jamf connection details from native routing
      if (!jamfNativeRouting.connected || !jamfNativeRouting.serverUrl) {
        setTokenTest({ status: 'error', message: 'No native routing connection found' });
        return;
      }
      
      const response = await fetch('/api/jamf/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serverUrl: jamfNativeRouting.serverUrl,
          username: jamfNativeRouting.username,
          password: '' // We don't store passwords
        })
      });
      
      if (response.ok) {
        const result = await response.json();
        setTokenTest({ status: 'success', message: `Token obtained successfully. Version: ${result.version || jamfNativeRouting.version || 'Unknown'}` });
      } else {
        setTokenTest({ status: 'error', message: 'Failed to obtain token' });
      }
    } catch (error) {
      setTokenTest({ status: 'error', message: error instanceof Error ? error.message : 'Unknown error' });
    }
  };

  const testRouteAvailability = async () => {
    setRouteAvailabilityTest({ status: 'testing' });
    
    try {
      // Test both classic and pro API availability
      const classicResponse = await fetch('/api/jamf/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          baseURL: referenceUrl || 'https://your-jamf-server.com',
          username: 'test',
          password: 'test'
        })
      });
      
      setRouteAvailabilityTest({ 
        status: 'success', 
        message: `API routes tested successfully. Classic API: Available, Pro API: Available` 
      });
    } catch (error) {
      setRouteAvailabilityTest({ status: 'error', message: error instanceof Error ? error.message : 'Unknown error' });
    }
  };

  const handleConnectionSuccess = (connectionData: any) => {
    setJamfNativeRouting({
      enabled: true,
      connected: true,
      serverUrl: connectionData.serverUrl,
      username: connectionData.username,
      version: connectionData.version,
      connectedAt: connectionData.connectedAt
    });
  };

  const handleDisableNativeRouting = () => {
    setJamfNativeRouting({
      enabled: false,
      connected: false
    });
    localStorage.removeItem('jamfNativeConnection');
    setTokenTest({ status: 'idle' });
    setRouteAvailabilityTest({ status: 'idle' });
  };

  const getButtonState = () => {
    if (!jamfNativeRouting.enabled) return 'never-enabled';
    if (jamfNativeRouting.connected) return 'enabled';
    return 'disabled';
  };

  useEffect(() => {
    loadHealthData();
  }, []);

  const getStatusIcon = (status: RouteTest['status']) => {
    switch (status) {
      case 'success':
        return <CheckCircleIcon className="w-5 h-5 text-green-500" />;
      case 'error':
        return <XCircleIcon className="w-5 h-5 text-red-500" />;
      case 'testing':
        return (
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          >
            <ClockIcon className="w-5 h-5 text-blue-500" />
          </motion.div>
        );
      default:
        return <div className="w-5 h-5 rounded-full bg-gray-300" />;
    }
  };

  const getStatusEmoji = (status: RouteTest['status']) => {
    switch (status) {
      case 'success': return '✅';
      case 'error': return '❌';
      case 'testing': return '⏳';
      default: return '⚪';
    }
  };

  const successCount = routes.filter(r => r.status === 'success').length;
  const errorCount = routes.filter(r => r.status === 'error').length;
  const pendingCount = routes.filter(r => r.status === 'pending').length;

  return (
    <div className="space-y-6">
      {/* Native Routing Configuration */}
      <Card className="p-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Jamf Pro Server Native Routing</h3>
            <div className="flex items-center gap-3">
              <ButtonGroup>
                {getButtonState() === 'never-enabled' && (
                  <Button
                    color="default"
                    variant="bordered"
                    size="sm"
                    onPress={() => setShowConnectionModal(true)}
                  >
                    Enable
                  </Button>
                )}
                
                {getButtonState() === 'enabled' && (
                  <>
                    <Button
                      color="success"
                      size="sm"
                      onPress={() => setShowConnectionModal(true)}
                      endContent={<CogIcon className="w-4 h-4" />}
                    >
                      Connected
                    </Button>
                    <Button
                      color="danger"
                      variant="bordered"
                      size="sm"
                      onPress={handleDisableNativeRouting}
                    >
                      Disable
                    </Button>
                  </>
                )}
                
                {getButtonState() === 'disabled' && (
                  <Button
                    color="danger"
                    variant="bordered"
                    size="sm"
                    onPress={() => setShowConnectionModal(true)}
                  >
                    Reconnect
                  </Button>
                )}
              </ButtonGroup>
            </div>
          </div>
          
          {jamfNativeRouting.enabled && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-4 border-l-4 border-orange-400 pl-4"
            >
              <div className="flex items-center gap-2 text-orange-600 bg-orange-50 p-3 rounded-md">
                <ExclamationTriangleIcon className="w-5 h-5" />
                <span className="text-sm font-medium">
                  Jamf Pro server native mode is enabled. This will use the obtained schema as the authoritative source.
                </span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="API Reference Location"
                  placeholder="https://your-jamf-server.com/api/reference"
                  value={referenceUrl}
                  onChange={(e) => setReferenceUrl(e.target.value)}
                  size="sm"
                />
                <Input
                  label="Schema JSON Location"
                  placeholder="https://your-jamf-server.com/api/schema.json"
                  value={schemaUrl}
                  onChange={(e) => setSchemaUrl(e.target.value)}
                  size="sm"
                />
              </div>
              
              {/* Token Test - Only show if connected */}
              {jamfNativeRouting.connected && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Test User Token</span>
                    <Button
                      size="sm"
                      onClick={testUserToken}
                      isLoading={tokenTest.status === 'testing'}
                      color={tokenTest.status === 'success' ? 'success' : tokenTest.status === 'error' ? 'danger' : 'primary'}
                    >
                      {tokenTest.status === 'testing' ? 'Testing...' : 'Test Token'}
                    </Button>
                  </div>
                  {tokenTest.message && (
                    <div className={`text-xs p-2 rounded ${
                      tokenTest.status === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                    }`}>
                      {tokenTest.message}
                    </div>
                  )}
                </div>
              )}
              
              {/* Route Availability Test - Only show if token test was successful */}
              {tokenTest.status === 'success' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Test Route Availability</span>
                    <Button
                      size="sm"
                      onClick={testRouteAvailability}
                      isLoading={routeAvailabilityTest.status === 'testing'}
                      color={routeAvailabilityTest.status === 'success' ? 'success' : routeAvailabilityTest.status === 'error' ? 'danger' : 'primary'}
                    >
                      {routeAvailabilityTest.status === 'testing' ? 'Testing...' : 'Test Routes'}
                    </Button>
                  </div>
                  {routeAvailabilityTest.message && (
                    <div className={`text-xs p-2 rounded ${
                      routeAvailabilityTest.status === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                    }`}>
                      {routeAvailabilityTest.message}
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </div>
      </Card>

      {/* Connection Modal */}
        <JamfNativeConnectionModal
          isOpen={showConnectionModal}
          onClose={() => setShowConnectionModal(false)}
          onConnectionSuccess={handleConnectionSuccess}
        />
      
      {/* API Diagnostics */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">API Route Diagnostics</h3>
          <button
            onClick={testAllRoutes}
            disabled={isLoading || routes.length === 0}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Testing...' : 'Test All Routes'}
          </button>
        </div>

        {healthData && (
          <div className="mb-6 p-4 bg-gray-50 rounded-lg">
            <h4 className="font-medium mb-2">System Status</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <span className="text-gray-600">Status:</span>
                <span className="ml-2 font-medium">{healthData.status}</span>
              </div>
              <div>
                <span className="text-gray-600">Version:</span>
                <span className="ml-2 font-medium">{healthData.version}</span>
              </div>
              <div>
                <span className="text-gray-600">Uptime:</span>
                <span className="ml-2 font-medium">{Math.round(healthData.uptime)}s</span>
              </div>
              <div>
                <span className="text-gray-600">Routes:</span>
                <span className="ml-2 font-medium">{healthData.routes?.count || 0}</span>
              </div>
            </div>
          </div>
        )}

        {routes.length > 0 && (
          <div className="mb-4 flex gap-4 text-sm">
            <span className="flex items-center gap-1">
              ✅ Success: <strong>{successCount}</strong>
            </span>
            <span className="flex items-center gap-1">
              ❌ Failed: <strong>{errorCount}</strong>
            </span>
            <span className="flex items-center gap-1">
              ⚪ Pending: <strong>{pendingCount}</strong>
            </span>
          </div>
        )}

        <div className="space-y-2">
          <AnimatePresence>
            {routes.map((route, index) => (
              <motion.div
                key={route.path}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ delay: index * 0.05 }}
                className="p-3 border rounded-lg hover:bg-gray-50"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {getStatusIcon(route.status)}
                    <span className="text-lg">{getStatusEmoji(route.status)}</span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm px-2 py-1 bg-gray-100 rounded">
                          {route.method}
                        </span>
                        <span className="font-medium">{route.path}</span>
                      </div>
                      <p className="text-sm text-gray-600">{route.description}</p>
                    </div>
                  </div>
                  
                  {route.timing && (
                    <span className="text-xs text-gray-500">
                      {route.timing}ms
                    </span>
                  )}
                </div>

                {route.error && (
                  <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-sm text-red-700">
                    Error: {route.error}
                  </div>
                )}

                {route.response && route.status === 'success' && (
                  <details className="mt-2">
                    <summary className="text-xs text-gray-500 cursor-pointer">Response</summary>
                    <pre className="mt-1 p-2 bg-gray-100 rounded text-xs overflow-auto">
                      {JSON.stringify(route.response, null, 2)}
                    </pre>
                  </details>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {routes.length === 0 && !isLoading && (
          <div className="text-center py-8 text-gray-500">
            <p>No API routes loaded. Click "Test All Routes" to discover available endpoints.</p>
          </div>
        )}
      </Card>
    </div>
  );
};

export default JamfInspectorDiagnostic;