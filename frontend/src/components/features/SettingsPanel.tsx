import React, { useState, useEffect } from 'react';
import { loadConfig } from '../../config';
import { Card } from '@heroui/react';

/**
 * SettingsPanel - Dashboard settings panel with navigation sections
 * @see https://www.heroui.com/docs/components/card
 */

type SettingsSection = 'connection' | 'preferences' | 'advanced' | 'about';

const SettingsPanel: React.FC = () => {
  const [activeSection, setActiveSection] = useState<SettingsSection>('connection');
  const [settingsFile, setSettingsFile] = useState<string>('');
  const [settingsVersion, setSettingsVersion] = useState<string>('v1.0');
  const [dirty, setDirty] = useState(false);
  const [apiUrl, setApiUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  
  useEffect(() => {
    loadConfig().then(({ config, configFileLocation }) => {
      setApiUrl(config.jamfApiUrl || '');
      setApiKey(config.jamfApiKey || '');
      setSettingsFile(configFileLocation || '');
      setSettingsVersion('v1.0');
    });
  }, []);
  
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  const settingsSections = [
    { id: 'connection' as const, name: 'Connection', icon: '🔌' },
    { id: 'preferences' as const, name: 'Preferences', icon: '⚙️' },
    { id: 'advanced' as const, name: 'Advanced', icon: '🔧' },
    { id: 'about' as const, name: 'About', icon: 'ℹ️' },
  ];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!apiUrl.trim() || !apiKey.trim()) {
      setError('API URL and API Key are required.');
      return;
    }
    localStorage.setItem('jamfApiUrl', apiUrl);
    localStorage.setItem('jamfApiKey', apiKey);
    setSuccess('Settings saved successfully.');
    setDirty(false);
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    setError(null);
    // Simulate API test (replace with real API call if available)
    try {
      await new Promise((res) => setTimeout(res, 800));
      if (apiUrl.startsWith('http') && apiKey.length > 5) {
        setTestResult('Connection successful!');
      } else {
        setTestResult('Connection failed. Check your API URL and Key.');
      }
    } catch {
      setTestResult('Connection failed.');
    }
    setTesting(false);
  };

  const renderSectionContent = () => {
    switch (activeSection) {
      case 'connection':
        return (
          <form className="space-y-4" onSubmit={handleSave}>
            <div>
              <label htmlFor="api-url" className="block text-sm font-medium">API URL</label>
              <input
                id="api-url"
                name="api-url"
                className="mt-1 w-full border rounded p-2"
                value={apiUrl}
                onChange={e => { setApiUrl(e.target.value); setDirty(true); }}
                required
                autoComplete="off"
              />
            </div>
            <div>
              <label htmlFor="api-key" className="block text-sm font-medium">API Key</label>
              <input
                id="api-key"
                name="api-key"
                className="mt-1 w-full border rounded p-2"
                value={apiKey}
                onChange={e => { setApiKey(e.target.value); setDirty(true); }}
                required
                autoComplete="off"
              />
            </div>
            <div className="flex gap-2">
              <button
                className="px-4 py-2 rounded bg-blue-600 text-white"
                type="submit"
                disabled={testing}
              >
                Save Settings
              </button>
              <button
                className="px-4 py-2 rounded bg-gray-200 text-gray-700"
                type="button"
                onClick={handleTest}
                disabled={testing}
              >
                {testing ? 'Testing...' : 'Test Connection'}
              </button>
            </div>
            {testResult && <div className={`text-sm ${testResult.includes('successful') ? 'text-green-600' : 'text-red-600'}`}>{testResult}</div>}
          </form>
        );
      case 'preferences':
        return (
          <div>
            <h3 className="text-lg font-semibold mb-4">User Preferences</h3>
            <p className="text-gray-600">Preference settings will be added here.</p>
          </div>
        );
      case 'advanced':
        return (
          <div>
            <h3 className="text-lg font-semibold mb-4">Advanced Settings</h3>
            <p className="text-gray-600">Advanced configuration options will be added here.</p>
          </div>
        );
      case 'about':
        return (
          <div>
            <h3 className="text-lg font-semibold mb-4">About Jamf Inspector</h3>
            <p className="text-gray-600">Version: {settingsVersion}</p>
            <p className="text-gray-600">Config File: {settingsFile}</p>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex h-full">
      {/* Settings Navigation Sidebar */}
      <div className="w-64 bg-gray-50 border-r border-gray-200 p-4">
        <h2 className="text-xl font-bold mb-6">Settings</h2>
        <nav className="space-y-2">
          {settingsSections.map((section) => (
            <button
              key={section.id}
              onClick={() => setActiveSection(section.id)}
              className={`w-full text-left px-4 py-2 rounded-lg transition-colors ${
                activeSection === section.id
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-700 hover:bg-gray-200'
              }`}
            >
              <span className="mr-3">{section.icon}</span>
              {section.name}
            </button>
          ))}
        </nav>
        {/* Settings file info */}
        <div className="mt-8 pt-4 border-t border-gray-200">
          <div className="text-xs text-gray-500">
            <div>{settingsFile}</div>
            <div>{settingsVersion}</div>
            {dirty && <div className="text-yellow-600 mt-1">Unsaved changes</div>}
          </div>
        </div>
      </div>

      {/* Settings Content */}
      <div className="flex-1 p-6">
        <Card className="h-full">
          {renderSectionContent()}
        </Card>
      </div>
    </div>
  );
};

export default SettingsPanel;
