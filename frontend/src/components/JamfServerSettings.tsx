import React, { useState } from 'react';
import { 
  Spinner, 
  Card, 
  Input, 
  Button, 
  Chip,
  Dropdown,
  DropdownTrigger,
  DropdownMenu,
  DropdownItem,
  Link
} from '@heroui/react';
import { JamfServerConnectionTest } from '../../../types/jamf';
import { Loader2, CheckCircle, XCircle, AlertCircle, ChevronDown } from 'lucide-react';
import { useGlobalStatus } from '../context/GlobalStatusContext';

/**
 * JamfServerSettings - Comprehensive Jamf Pro server connection settings
 * @see https://developer.jamf.com/jamf-pro/reference/classic-api
 */
const JamfServerSettings: React.FC = () => {
  // Load config from localStorage or default
  const defaultHost = 'mdm.19parkinc.com';
  const defaultPort = '8443';
  const defaultUsername = 'jeremiah';
  const defaultPassword = 'J3r3miah$9000!';
  const [host, setHost] = useState(() => localStorage.getItem('jamfHost') || defaultHost);
  const [port, setPort] = useState(() => localStorage.getItem('jamfPort') || defaultPort);
  const [username, setUsername] = useState(() => localStorage.getItem('jamfUsername') || defaultUsername);
  const [password, setPassword] = useState(() => localStorage.getItem('jamfPassword') || defaultPassword);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [connectionResult, setConnectionResult] = useState<JamfServerConnectionTest | null>(null);
  const [showEndpointCheck, setShowEndpointCheck] = useState(false);
  const [customApiRef, setCustomApiRef] = useState('');
  const [customSwagger, setCustomSwagger] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [endpointTestResults, setEndpointTestResults] = useState<{
    apiRef: { testing: boolean; success: boolean | null; error?: string };
    swagger: { testing: boolean; success: boolean | null; error?: string };
  }>({
    apiRef: { testing: false, success: null },
    swagger: { testing: false, success: null }
  });

  const { setShowDebugLog } = useGlobalStatus();

  const testConnection = async (withDebugLogging = false) => {
    if (withDebugLogging) {
      setShowDebugLog(true);
    }
    
    setTesting(true);
    setConnectionResult(null);
    
    const serverUrl = `https://${host}:${port}`;
    
    try {
      const res = await fetch('/api/jamf/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serverUrl,
          username,
          password,
        }),
      });
      
      if (!res.ok) throw new Error(`Connection failed: ${res.status} ${res.statusText}`);
      
      const result: JamfServerConnectionTest = await res.json();
      setConnectionResult(result);
    } catch (err) {
      setConnectionResult({
        success: false,
        serverUrl,
        version: 'Unknown',
        apis: { 
          classic: { available: false, docUrl: '', schemaUrl: '' }, 
          pro: { available: false, docUrl: '', schemaUrl: '' } 
        },
        error: err instanceof Error ? err.message : 'Failed to connect',
      });
    }
    setTesting(false);
    setShowDropdown(false);
  };

  const saveConnection = async () => {
    if (!connectionResult?.success) {
      alert('Please test the connection first and ensure it succeeds before saving.');
      return;
    }

    setSaving(true);
    const serverUrl = `https://${host}:${port}`;
    
    try {
      const res = await fetch('/api/config/jamf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serverUrl,
          username,
          password,
          host,
          port,
          version: connectionResult.version,
          apis: connectionResult.apis,
        }),
      });
      
      if (!res.ok) throw new Error(`Failed to save: ${res.status} ${res.statusText}`);
      
      // Save to localStorage as backup
      localStorage.setItem('jamfHost', host);
      localStorage.setItem('jamfPort', port);
      localStorage.setItem('jamfUsername', username);
      localStorage.setItem('jamfPassword', password);
      localStorage.setItem('jamfConnectionActive', 'true');
      
      // Trigger a page reload to update the entire app with new connection
      window.location.reload();
    } catch (err) {
      alert(`Failed to save connection: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
    setSaving(false);
  };

  const testCustomEndpoints = async () => {
    const serverUrl = `https://${host}:${port}`;
    const apiRefUrl = customApiRef || `${serverUrl}/api/doc/`;
    const swaggerUrl = customSwagger || `${serverUrl}/api/doc/schema/`;

    // Reset previous results
    setEndpointTestResults({
      apiRef: { testing: true, success: null },
      swagger: { testing: true, success: null }
    });

    // Test API Reference endpoint
    try {
      const apiRefResponse = await fetch(apiRefUrl);
      setEndpointTestResults(prev => ({
        ...prev,
        apiRef: { testing: false, success: apiRefResponse.ok, error: apiRefResponse.ok ? undefined : `Status: ${apiRefResponse.status}` }
      }));
    } catch (error) {
      setEndpointTestResults(prev => ({
        ...prev,
        apiRef: { testing: false, success: false, error: error instanceof Error ? error.message : 'Failed to fetch' }
      }));
    }

    // Test Swagger JSON endpoint
    try {
      const swaggerResponse = await fetch(swaggerUrl);
      setEndpointTestResults(prev => ({
        ...prev,
        swagger: { testing: false, success: swaggerResponse.ok, error: swaggerResponse.ok ? undefined : `Status: ${swaggerResponse.status}` }
      }));
    } catch (error) {
      setEndpointTestResults(prev => ({
        ...prev,
        swagger: { testing: false, success: false, error: error instanceof Error ? error.message : 'Failed to fetch' }
      }));
    }

    console.log('Testing custom endpoints:', { customApiRef: apiRefUrl, customSwagger: swaggerUrl });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Input
            label="Host"
            labelPlacement="outside"
            placeholder={defaultHost}
            value={host}
            onChange={(e) => setHost(e.target.value)}
            variant="bordered"
            className="w-full"
          />
        </div>
        <div className="space-y-2">
          <Input
            label="Port"
            labelPlacement="outside"
            placeholder={defaultPort}
            value={port}
            onChange={(e) => setPort(e.target.value)}
            variant="bordered"
            className="w-full"
          />
        </div>
        <div className="space-y-2">
          <Input
            label="API Username"
            labelPlacement="outside"
            placeholder={defaultUsername}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            variant="bordered"
            className="w-full"
          />
        </div>
        <div className="space-y-2">
          <Input
            label="API Password"
            labelPlacement="outside"
            placeholder="Enter password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            variant="bordered"
            className="w-full"
          />
        </div>
      </div>
      
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-0">
          <Button 
            color="primary"
            isLoading={testing}
            onPress={() => testConnection(false)}
            className="rounded-r-none"
          >
            Test
          </Button>
          
          <Dropdown>
            <DropdownTrigger>
              <Button
                isIconOnly
                color="primary"
                variant="solid"
                className="rounded-l-none border-l border-primary-600 min-w-8 w-8"
                isDisabled={testing}
              >
                <ChevronDown className="w-4 h-4" />
              </Button>
            </DropdownTrigger>
            <DropdownMenu>
              <DropdownItem
                key="debug"
                onPress={() => testConnection(true)}
              >
                with Debug Logging
              </DropdownItem>
            </DropdownMenu>
          </Dropdown>
        </div>
        
        <Button
          color="success"
          isLoading={saving}
          onPress={saveConnection}
          isDisabled={!connectionResult?.success}
        >
          Save
        </Button>
      </div>

      {connectionResult && (
        <Card className="p-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold">Connection Test Results</h3>
              <Chip 
                color={connectionResult.success ? "success" : "danger"}
                variant="flat"
                size="sm"
              >
                {connectionResult.success ? 'SUCCESS' : 'FAILED'}
              </Chip>
            </div>
            
            <div className="text-sm">
              <strong>Server URL:</strong> {connectionResult.serverUrl}
            </div>
            
            {connectionResult.version && (
              <div className="text-sm">
                <strong>Jamf Pro Version:</strong> {connectionResult.version}
              </div>
            )}
            
            <div className="space-y-2">
              <h4 className="font-medium text-sm">API Availability:</h4>
              <div className="flex gap-3">
                <Chip
                  color={connectionResult.apis.classic.available ? "success" : "danger"}
                  variant="flat"
                  size="sm"
                >
                  Classic API: {connectionResult.apis.classic.available ? 'Available' : 'Not Available'}
                </Chip>
                {connectionResult.apis.classic.docUrl && (
                  <Link href={connectionResult.apis.classic.docUrl} isExternal size="sm">
                    docs
                  </Link>
                )}
              </div>
              <div className="flex gap-3 mt-2">
                <Chip
                  color={connectionResult.apis.pro.available ? "success" : "danger"}
                  variant="flat"
                  size="sm"
                >
                  Jamf Pro API: {connectionResult.apis.pro.available ? 'Available' : 'Not Available'}
                </Chip>
                {connectionResult.apis.pro.docUrl && (
                  <Link href={connectionResult.apis.pro.docUrl} isExternal size="sm">
                    docs
                  </Link>
                )}
              </div>
            </div>
            
            {connectionResult.error && (
              <Chip color="danger" variant="flat" className="text-wrap">
                Error: {connectionResult.error}
              </Chip>
            )}
            
            {!connectionResult.success && (
              <div className="space-y-3">
                <Button
                  variant="light"
                  size="sm"
                  onClick={() => setShowEndpointCheck(!showEndpointCheck)}
                >
                  {showEndpointCheck ? 'Hide' : 'Show'} Endpoint Check
                </Button>
                
                {showEndpointCheck && (
                  <Card className="p-4 bg-default-50">
                    <h5 className="font-medium text-sm mb-3">Override API Endpoints</h5>
                    <div className="space-y-3">
                      <Input
                        label="API Reference URL"
                        labelPlacement="outside"
                        size="sm"
                        value={customApiRef}
                        onChange={(e) => setCustomApiRef(e.target.value)}
                        placeholder={`${connectionResult.serverUrl}/api/reference`}
                        variant="bordered"
                      />
                      <Input
                        label="Swagger JSON URL"
                        labelPlacement="outside"
                        size="sm"
                        value={customSwagger}
                        onChange={(e) => setCustomSwagger(e.target.value)}
                        placeholder={`${connectionResult.serverUrl}/api/swagger.json`}
                        variant="bordered"
                      />
                      <Button
                        size="sm"
                        color="primary"
                        variant="bordered"
                        onClick={testCustomEndpoints}
                        isLoading={endpointTestResults.apiRef.testing || endpointTestResults.swagger.testing}
                        startContent={!endpointTestResults.apiRef.testing && !endpointTestResults.swagger.testing ? undefined : <Loader2 className="w-3 h-3 animate-spin" />}
                      >
                        {(endpointTestResults.apiRef.testing || endpointTestResults.swagger.testing) ? (
                          'Testing...'
                        ) : (
                          'Test Custom Endpoints'
                        )}
                      </Button>
                      
                      {/* Endpoint Test Results */}
                      {(endpointTestResults.apiRef.success !== null || endpointTestResults.swagger.success !== null) && (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="text-sm">API Reference:</span>
                            {endpointTestResults.apiRef.testing ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : endpointTestResults.apiRef.success ? (
                              <Chip color="success" size="sm" variant="flat" startContent={<CheckCircle className="w-3 h-3" />}>
                                Success
                              </Chip>
                            ) : endpointTestResults.apiRef.success === false ? (
                              <Chip color="danger" size="sm" variant="flat" startContent={<XCircle className="w-3 h-3" />}>
                                Failed
                              </Chip>
                            ) : null}
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <span className="text-sm">Swagger JSON:</span>
                            {endpointTestResults.swagger.testing ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : endpointTestResults.swagger.success ? (
                              <Chip color="success" size="sm" variant="flat" startContent={<CheckCircle className="w-3 h-3" />}>
                                Success
                              </Chip>
                            ) : endpointTestResults.swagger.success === false ? (
                              <Chip color="danger" size="sm" variant="flat" startContent={<XCircle className="w-3 h-3" />}>
                                Failed
                              </Chip>
                            ) : null}
                          </div>
                        </div>
                      )}
                    </div>
                    
                    {(connectionResult || endpointTestResults.apiRef.success !== null || endpointTestResults.swagger.success !== null) && (
                      <Card className="mt-3 p-3 bg-default-100">
                        <h6 className="text-xs font-medium mb-2">Debug JSON:</h6>
                        <pre className="text-xs text-default-600 whitespace-pre-wrap overflow-auto max-h-40">
                          {JSON.stringify({
                            connectionResult,
                            endpointTestResults: {
                              apiRef: endpointTestResults.apiRef,
                              swagger: endpointTestResults.swagger,
                              customApiRef,
                              customSwagger
                            }
                          }, null, 2)}
                        </pre>
                      </Card>
                    )}
                  </Card>
                )}
              </div>
            )}
          </div>
        </Card>
      )}
      
      <div className="text-xs text-default-500">
        Reference: <Link href="https://developer.jamf.com/jamf-pro/reference/classic-api" isExternal size="sm">Jamf Pro API Docs</Link>
      </div>
    </div>
  );
};

export default JamfServerSettings;
