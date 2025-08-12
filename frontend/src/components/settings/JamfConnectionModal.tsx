import React, { useState, useEffect } from 'react';
import { Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, Button, Input, Card } from '@heroui/react';
import { CheckCircleIcon, XCircleIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { postJamfTestConnection } from '../../api/jamfAuth';

interface JamfConnectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConnectionSuccess: (connectionData: any) => void;
}

interface ConnectionData {
  serverUrl: string;
  username: string;
  password: string;
}

interface ConnectionStatus {
  status: 'idle' | 'testing' | 'success' | 'error';
  message?: string;
  data?: any;
}

const JamfConnectionModal: React.FC<JamfConnectionModalProps> = ({
  isOpen,
  onClose,
  onConnectionSuccess
}) => {
  const [connectionData, setConnectionData] = useState<ConnectionData>({
    serverUrl: '',
    username: '',
    password: ''
  });
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>({ status: 'idle' });

  // Load existing connection data if available
  useEffect(() => {
    if (isOpen) {
      const existing = localStorage.getItem('jamfNativeConnection');
      if (existing) {
        try {
          const parsed = JSON.parse(existing);
          setConnectionData({
            serverUrl: parsed.serverUrl || '',
            username: parsed.username || '',
            password: '' // Never pre-fill password for security
          });
        } catch (e) {
          console.error('Failed to parse existing connection data:', e);
        }
      }
    }
  }, [isOpen]);

  const handleInputChange = (field: keyof ConnectionData, value: string) => {
    setConnectionData(prev => ({ ...prev, [field]: value }));
    // Reset status when user changes input
    if (connectionStatus.status !== 'idle') {
      setConnectionStatus({ status: 'idle' });
    }
  };

  const testConnection = async () => {
    if (!connectionData.serverUrl || !connectionData.username || !connectionData.password) {
      setConnectionStatus({
        status: 'error',
        message: 'Please fill in all fields'
      });
      return;
    }

    setConnectionStatus({ status: 'testing' });

    try {
      const result = await postJamfTestConnection({
        serverUrl: connectionData.serverUrl,
        username: connectionData.username,
        password: connectionData.password
      });

      if (result.success) {
        const connectionInfo = {
          ...connectionData,
          version: result.version,
          connected: true,
          connectedAt: new Date().toISOString()
        };

        // Save connection data (without password) to localStorage
        const { password, ...dataToStore } = connectionInfo;
        localStorage.setItem('jamfNativeConnection', JSON.stringify(dataToStore));

        setConnectionStatus({
          status: 'success',
          message: `Successfully connected to Jamf Pro ${result.version || 'server'}`,
          data: connectionInfo
        });

        // Call success callback after a brief delay to show success message
        setTimeout(() => {
          onConnectionSuccess(connectionInfo);
          onClose();
        }, 1500);
      } else {
        setConnectionStatus({
          status: 'error',
          message: result.error || 'Connection failed'
        });
      }
    } catch (error) {
      setConnectionStatus({
        status: 'error',
        message: error instanceof Error ? error.message : 'Connection test failed'
      });
    }
  };

  const getStatusIcon = () => {
    switch (connectionStatus.status) {
      case 'testing':
        return <div className="animate-spin w-5 h-5 border-2 border-primary border-t-transparent rounded-full" />;
      case 'success':
        return <CheckCircleIcon className="w-5 h-5 text-success" />;
      case 'error':
        return <XCircleIcon className="w-5 h-5 text-danger" />;
      default:
        return null;
    }
  };

  const isFormValid = connectionData.serverUrl && connectionData.username && connectionData.password;
  const isProcessing = connectionStatus.status === 'testing';

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={onClose}
      size="lg"
      backdrop="blur"
      isDismissable={!isProcessing}
      hideCloseButton={isProcessing}
    >
      <ModalContent>
        <ModalHeader className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-semibold">Jamf Pro Server Connection</h2>
            {connectionStatus.status === 'success' && (
              <CheckCircleIcon className="w-6 h-6 text-success" />
            )}
          </div>
          <p className="text-sm text-default-500">
            Connect to your Jamf Pro server to enable native routing
          </p>
        </ModalHeader>

        <ModalBody className="gap-4">
          <div className="space-y-4">
            <Input
              label="Server URL"
              placeholder="https://your-jamf-server.com"
              value={connectionData.serverUrl}
              onValueChange={(value) => handleInputChange('serverUrl', value)}
              disabled={isProcessing}
              description="Full URL to your Jamf Pro server"
              required
            />

            <Input
              label="Username"
              placeholder="admin"
              value={connectionData.username}
              onValueChange={(value) => handleInputChange('username', value)}
              disabled={isProcessing}
              description="Jamf Pro administrator username"
              required
            />

            <Input
              label="Password"
              type="password"
              placeholder="Enter password"
              value={connectionData.password}
              onValueChange={(value) => handleInputChange('password', value)}
              disabled={isProcessing}
              description="Password for the Jamf Pro account"
              required
            />
          </div>

          {connectionStatus.message && (
            <Card className={`p-3 ${
              connectionStatus.status === 'success' 
                ? 'bg-success/10 border-success/20' 
                : connectionStatus.status === 'error'
                ? 'bg-danger/10 border-danger/20'
                : 'bg-warning/10 border-warning/20'
            }`}>
              <div className="flex items-center gap-2">
                {getStatusIcon()}
                <span className={`text-sm ${
                  connectionStatus.status === 'success' 
                    ? 'text-success-700' 
                    : connectionStatus.status === 'error'
                    ? 'text-danger-700'
                    : 'text-warning-700'
                }`}>
                  {connectionStatus.message}
                </span>
              </div>
            </Card>
          )}

          {connectionStatus.status === 'idle' && (
            <Card className="p-3 bg-primary/5 border-primary/20">
              <div className="flex items-start gap-2">
                <ExclamationTriangleIcon className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                <div className="text-sm text-primary-700">
                  <p className="font-medium mb-1">Before proceeding:</p>
                  <ul className="list-disc list-inside space-y-1 text-xs">
                    <li>Ensure your Jamf Pro server is accessible</li>
                    <li>Use an admin account with API access</li>
                    <li>Check that API endpoints are enabled in Jamf Pro</li>
                  </ul>
                </div>
              </div>
            </Card>
          )}
        </ModalBody>

        <ModalFooter>
          <Button 
            color="default" 
            variant="light" 
            onPress={onClose}
            disabled={isProcessing}
          >
            Cancel
          </Button>
          <Button 
            color="primary" 
            onPress={testConnection}
            disabled={!isFormValid || isProcessing}
            isLoading={isProcessing}
          >
            {isProcessing ? 'Testing Connection...' : 'Test & Connect'}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default JamfConnectionModal;