import React, { useState, useEffect } from 'react';
import { Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, Button, Input, Card, Divider } from '@heroui/react';
import { CheckCircleIcon, XCircleIcon, ExclamationTriangleIcon, Cog6ToothIcon } from '@heroicons/react/24/outline';
import { JamfClientService, JamfConnectionStep } from '../../services/jamfClientService';
import { useGlobalStatus } from '../../context/GlobalStatusContext';

interface JamfNativeConnectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConnectionSuccess: (connectionData: any) => void;
}

interface ConnectionData {
  domain: string;
  port: string;
  username: string;
  password: string;
}

const JamfNativeConnectionModal: React.FC<JamfNativeConnectionModalProps> = ({
  isOpen,
  onClose,
  onConnectionSuccess
}) => {
  const { setShowDebugLog } = useGlobalStatus();
  const [connectionData, setConnectionData] = useState<ConnectionData>({
    domain: 'mdm.19parkinc.com',
    port: '8443',
    username: 'jeremiah',
    password: ''
  });

  const [validationErrors, setValidationErrors] = useState<{
    domain?: string;
    port?: string;
  }>({});
  
  const [connectionSteps, setConnectionSteps] = useState<JamfConnectionStep[]>([
    { step: 'base', status: 'pending', message: 'Test base server connection' },
    { step: 'apis', status: 'pending', message: 'Check API availability' },
    { step: 'docs', status: 'pending', message: 'Load documentation and schema' },
    { step: 'auth', status: 'pending', message: 'Test authentication (when credentials provided)' }
  ]);

  const [serverConnected, setServerConnected] = useState(false);
  const [showCredentials, setShowCredentials] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [jamfService] = useState(() => new JamfClientService((msg) => {
    // Enable debug log and send messages
    setShowDebugLog(true);
    console.log(`[Jamf] ${msg}`);
  }));

  // Load existing connection data if available
  useEffect(() => {
    if (isOpen) {
      const existing = localStorage.getItem('jamfNativeConnection');
      if (existing) {
        try {
          const parsed = JSON.parse(existing);
          if (parsed.domain && parsed.port) {
            setConnectionData(prev => ({
              ...prev,
              domain: parsed.domain || '',
              port: parsed.port || '8443',
              username: parsed.username || '',
              password: '' // Never pre-fill password for security
            }));
          }
        } catch (e) {
          console.error('Failed to parse existing connection data:', e);
        }
      }
    }
  }, [isOpen]);

  const validateInput = (field: keyof ConnectionData, value: string): string | undefined => {
    if (field === 'domain') {
      // Basic domain validation - no protocol, valid characters
      if (!value.trim()) return 'Domain is required';
      if (value.includes('://')) return 'Domain should not include protocol (https://)';
      if (!/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(value.trim())) {
        return 'Please enter a valid domain (e.g., mdm.company.com)';
      }
    }
    if (field === 'port') {
      if (!value.trim()) return 'Port is required';
      const portNum = parseInt(value, 10);
      if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
        return 'Port must be a number between 1 and 65535';
      }
    }
    return undefined;
  };

  const handleInputChange = (field: keyof ConnectionData, value: string) => {
    // Validate input and update errors
    const error = validateInput(field, value);
    setValidationErrors(prev => ({ ...prev, [field]: error }));
    
    setConnectionData(prev => ({ ...prev, [field]: value }));
    
    // Reset connection state when domain/port changes
    if (field === 'domain' || field === 'port') {
      setServerConnected(false);
      setShowCredentials(false);
      resetSteps();
    }
  };

  const resetSteps = () => {
    setConnectionSteps([
      { step: 'base', status: 'pending', message: 'Test base server connection' },
      { step: 'apis', status: 'pending', message: 'Check API availability' },
      { step: 'docs', status: 'pending', message: 'Load documentation and schema' },
      { step: 'auth', status: 'pending', message: 'Test authentication (when credentials provided)' }
    ]);
  };

  const updateStep = (stepUpdate: JamfConnectionStep) => {
    setConnectionSteps(prev => prev.map(step => 
      step.step === stepUpdate.step ? { ...step, ...stepUpdate } : step
    ));
  };

  const testServerConnection = async () => {
    if (!connectionData.domain || !connectionData.port) {
      return;
    }

    setIsProcessing(true);
    resetSteps();

    try {
      const result = await jamfService.testFullConnection(
        connectionData.domain,
        connectionData.port,
        undefined,
        undefined,
        updateStep
      );

      if (result.connectionValid && result.classicApiAvailable && result.proApiAvailable && result.swaggerAvailable) {
        setServerConnected(true);
        setShowCredentials(true);
        
        // Save server connection data
        const serverData = {
          domain: connectionData.domain,
          port: connectionData.port,
          baseUrl: result.baseUrl,
          swaggerSchema: result.swaggerSchema,
          connectedAt: new Date().toISOString()
        };
        
        localStorage.setItem('jamfServerConnection', JSON.stringify(serverData));
      }
    } catch (error) {
      console.error('Server connection test failed:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  const testAuthentication = async () => {
    if (!connectionData.username || !connectionData.password || !serverConnected) {
      return;
    }

    setIsProcessing(true);
    updateStep({ step: 'auth', status: 'testing', message: 'Testing authentication...' });

    try {
      const authResult = await jamfService.testAuthentication(
        `https://${connectionData.domain}:${connectionData.port}`,
        connectionData.username,
        connectionData.password
      );

      if (authResult.success) {
        updateStep({ 
          step: 'auth', 
          status: 'success', 
          message: 'Authentication successful', 
          data: { token: authResult.token } 
        });

        // Save full connection data
        const connectionInfo = {
          domain: connectionData.domain,
          port: connectionData.port,
          baseUrl: `https://${connectionData.domain}:${connectionData.port}`,
          username: connectionData.username,
          token: authResult.token,
          connected: true,
          connectedAt: new Date().toISOString()
        };

        // Save connection data (without password) to localStorage
        const { password, ...dataToStore } = { ...connectionData, ...connectionInfo };
        localStorage.setItem('jamfNativeConnection', JSON.stringify(dataToStore));

        setTimeout(() => {
          onConnectionSuccess(connectionInfo);
          onClose();
        }, 1500);
      } else {
        updateStep({ 
          step: 'auth', 
          status: 'error', 
          message: authResult.error || 'Authentication failed' 
        });
      }
    } catch (error) {
      updateStep({ 
        step: 'auth', 
        status: 'error', 
        message: error instanceof Error ? error.message : 'Authentication test failed' 
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const getStepIcon = (step: JamfConnectionStep) => {
    switch (step.status) {
      case 'testing':
        return <div className="animate-spin w-4 h-4 border-2 border-primary border-t-transparent rounded-full" />;
      case 'success':
        return <CheckCircleIcon className="w-4 h-4 text-success" />;
      case 'error':
        return <XCircleIcon className="w-4 h-4 text-danger" />;
      default:
        return <div className="w-4 h-4 border-2 border-default-300 rounded-full" />;
    }
  };

  const isServerFormValid = connectionData.domain && connectionData.port && 
    !validationErrors.domain && !validationErrors.port;
  const isAuthFormValid = connectionData.username && connectionData.password;

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={onClose}
      backdrop="blur"
      isDismissable={!isProcessing}
      hideCloseButton={isProcessing}
      placement="center"
      classNames={{
        wrapper: "flex items-center justify-center p-4",
        base: "w-[40vw] min-w-[30vw] max-w-[40vw] min-h-[50vh] max-h-[80vh]",
        backdrop: "bg-gradient-to-tl from-zinc-900/20 via-zinc-900/20 to-zinc-900/20 backdrop-blur-md",
      }}
    >
      <ModalContent className="overflow-hidden bg-background/95 backdrop-blur-xl border border-white/10 shadow-2xl">{(onClose) => (
        <>
          <ModalHeader className="flex flex-col gap-1 pb-4 bg-gradient-to-r from-primary/5 to-secondary/5 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/20 backdrop-blur-sm border border-primary/30">
                <Cog6ToothIcon className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-foreground">Jamf Pro Native Connection</h2>
                <p className="text-sm text-foreground-500">
                  Test and configure direct connection to your Jamf Pro server
                </p>
              </div>
            </div>
          </ModalHeader>

          <ModalBody className="gap-4 h-auto overflow-y-scroll px-6 py-4 bg-gradient-to-b from-background/50 to-background/80">
            {/* Server Connection Section */}
            <Card className="p-4 bg-white/5 backdrop-blur-sm border border-white/10 shadow-lg">
              <div className="h-auto overflow-y-scroll">
                <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 rounded-full bg-gradient-to-r from-primary to-secondary"></div>
                <h3 className="text-base font-medium text-foreground">Server Connection</h3>
              </div>
              
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Domain</label>
                  <Input
                    placeholder="mdm.yourcompany.com"
                    value={connectionData.domain}
                    onValueChange={(value) => handleInputChange('domain', value)}
                    disabled={isProcessing}
                    size="sm"
                    variant="bordered"
                    description="Server domain (without https://)"
                    isInvalid={!!validationErrors.domain}
                    errorMessage={validationErrors.domain}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Port</label>
                  <Input
                    placeholder="8443"
                    value={connectionData.port}
                    onValueChange={(value) => handleInputChange('port', value)}
                    disabled={isProcessing}
                    size="sm"
                    variant="bordered"
                    description="Server port (usually 8443)"
                    isInvalid={!!validationErrors.port}
                    errorMessage={validationErrors.port}
                    required
                  />
                </div>
              </div>
              
              {connectionData.domain && connectionData.port && (
                <Card className="p-3 bg-primary/10 backdrop-blur-sm border border-primary/20 mb-3">
                  <p className="text-xs text-foreground-600">
                    Target: <span className="font-mono font-medium text-primary">https://{connectionData.domain}:{connectionData.port}</span>
                  </p>
                </Card>
              )}

              <Button 
                color="primary" 
                onPress={testServerConnection}
                disabled={!isServerFormValid || isProcessing}
                isLoading={isProcessing && !showCredentials}
                size="sm"
                className="w-full"
                variant="solid"
              >
                Test Server Connection
                </Button>
              </div>
            </Card>

            {/* Connection Steps */}
            <Card className="p-4 bg-white/5 backdrop-blur-sm border border-white/10 shadow-lg">
              <div className="h-auto overflow-y-scroll">
                <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 rounded-full bg-gradient-to-r from-success to-primary"></div>
                <h3 className="text-base font-medium text-foreground">Connection Status</h3>
              </div>
              
              <div className="space-y-2">
                {connectionSteps.map((step) => (
                  <div key={step.step} className="flex items-center gap-2 p-2 rounded-lg bg-white/5 backdrop-blur-sm border border-white/10">
                    <div className="flex-shrink-0">
                      {getStepIcon(step)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium capitalize text-foreground truncate">
                        {step.step} Connection
                      </div>
                      <div className={`text-xs truncate ${
                        step.status === 'success' ? 'text-success' :
                        step.status === 'error' ? 'text-danger' :
                        step.status === 'testing' ? 'text-primary' : 'text-foreground-400'
                      }`}>
                        {step.message}
                      </div>
                      {step.data?.token && (
                        <div className="text-xs text-foreground-400 font-mono truncate mt-1">
                          Token: {step.data.token.substring(0, 20)}...
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                </div>
              </div>
            </Card>

            {/* Authentication Section */}
            {showCredentials && (
              <Card className="p-4 bg-white/5 backdrop-blur-sm border border-white/10 shadow-lg">
                <div className="h-auto overflow-y-scroll">
                  <div className="flex items-center gap-2 mb-3">
                  <div className="w-2 h-2 rounded-full bg-gradient-to-r from-warning to-danger"></div>
                  <h3 className="text-base font-medium text-foreground">Authentication</h3>
                </div>
                
                <div className="space-y-3 mb-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Username</label>
                    <Input
                      placeholder="admin"
                      value={connectionData.username}
                      onValueChange={(value) => handleInputChange('username', value)}
                      disabled={isProcessing}
                      size="sm"
                      variant="bordered"
                      description="Jamf Pro administrator username"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Password</label>
                    <Input
                      type="password"
                      placeholder="Enter password"
                      value={connectionData.password}
                      onValueChange={(value) => handleInputChange('password', value)}
                      disabled={isProcessing}
                      size="sm"
                      variant="bordered"
                      description="Password for the Jamf Pro account"
                      required
                    />
                  </div>
                </div>

                <Button 
                  color="success" 
                  onPress={testAuthentication}
                  disabled={!isAuthFormValid || isProcessing}
                  isLoading={isProcessing && showCredentials}
                  size="sm"
                  className="w-full"
                  variant="solid"
                >
                  Test Authentication & Connect
                  </Button>
                </div>
              </Card>
            )}
          </ModalBody>

          <ModalFooter className="pt-4 bg-gradient-to-r from-background/50 to-background/80 border-t border-white/10">
            <Button 
              color="default" 
              variant="light" 
              onPress={onClose}
              disabled={isProcessing}
              size="sm"
            >
              Cancel
            </Button>
          </ModalFooter>
        </>
      )}
      </ModalContent>
    </Modal>
  );
};

export default JamfNativeConnectionModal;