import React, { useEffect, useState } from 'react';
import { Card, Dropdown } from '@heroui/react';
import { useLocation } from 'react-router-dom';

/**
 * DiagnosticsLayout - Layout wrapper for diagnostics tools section
 * Provides consistent, accessible layout for API Explorer and future diagnostic tools
 * @see /docs/AUTHORITATIVE.md
 * @see /.github/instructions/react-app.standards.instructions.md
 */
const DiagnosticsLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const [serverInfo, setServerInfo] = useState<{ server?: string; version?: string; user?: string }>({});
  const [apiVersions, setApiVersions] = useState<string[]>([]);
  const [selectedVersion, setSelectedVersion] = useState<string>('');

  useEffect(() => {
    // Fetch Jamf Pro server info
    fetch('/api/server')
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data) setServerInfo(data);
      });
    // Fetch available API versions from config
    fetch('/api/config')
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data && data.jamf && Array.isArray(data.jamf.apiVersions)) {
          setApiVersions(data.jamf.apiVersions);
          setSelectedVersion(data.jamf.apiVersions[0] || '');
        } else {
          // fallback to hardcoded versions if not present
          setApiVersions(['v10.35.0', 'v10.40.0', 'v11.0.0']);
          setSelectedVersion('v10.35.0');
        }
      });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <header className="bg-blue-950 text-white py-4 px-8 flex items-center justify-between shadow">
        <h1 className="text-xl font-bold">Diagnostic Tools</h1>
        <span className="text-sm text-blue-300">{location.pathname}</span>
      </header>
      <div className="flex flex-1">
        {/* Sidebar: Jamf Pro Settings & Version Selector */}
        <aside className="w-80 bg-blue-50 border-r border-blue-200 p-6 flex flex-col gap-6">
          <Card className="mb-4">
            <h2 className="text-lg font-semibold mb-2">Jamf Pro Settings</h2>
            <div className="space-y-2">
              <div className="text-sm text-gray-700">Server: <span className="font-mono">{serverInfo.server || '(unknown)'}</span></div>
              <div className="text-sm text-gray-700">Version: <span className="font-mono">{serverInfo.version || '(unknown)'}</span></div>
              <div className="text-sm text-gray-700">User: <span className="font-mono">{serverInfo.user || '(unknown)'}</span></div>
            </div>
          </Card>
          <Card>
            <h2 className="text-lg font-semibold mb-2">API Version</h2>
            <select
              className="w-full p-2 border rounded bg-white"
              aria-label="Select API Version"
              value={selectedVersion}
              onChange={e => setSelectedVersion(e.target.value)}
            >
              {apiVersions.map(v => (
                <option key={v} value={v}>{v}</option>
              ))}
            </select>
          </Card>
        </aside>
        {/* Main: API Explorer/Schema Viewer */}
        <main className="flex-1 flex flex-col items-center justify-start p-8">
          <Card className="w-full max-w-5xl mb-8 shadow-lg">
            {children}
          </Card>
        </main>
      </div>
    </div>
  );
};

export default DiagnosticsLayout;
