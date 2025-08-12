import React, { useState } from 'react';
import { Card } from '@heroui/react';
import { useQuery, useMutation } from '@tanstack/react-query';
// Server info now handled by connection testing
import { JamfServerInfo } from '../../../types/models';
import { postJamfTestConnection } from '../api/jamfAuth';

/**
 * APIExplorer - Diagnostic tool for Jamf Pro API troubleshooting and connection validation
 * Uses backend routes and Jamf Pro API reference to validate connection settings and version
 * @see https://developer.jamf.com/jamf-pro/reference/classic-api
 * @see https://www.postman.com/jamfpro/jamf-public-collections/collection/nmdfdo1/classic-api-v10-35-0?action=share&source=collection_link&creator=17761125
 */
export const APIExplorer: React.FC = () => {
  const [baseURL, setBaseURL] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string>('');

  // Server info is now obtained through connection testing

  interface JamfTestConnectionParams {
    serverUrl: string;
    username: string;
    password: string;
  }

  const mutation = useMutation<any, Error, JamfTestConnectionParams>({
    mutationFn: postJamfTestConnection,
    onSuccess: (data) => {
      setResult(data);
      setError('');
    },
    onError: (err: any) => {
      setResult(null);
      setError(err?.message || 'Connection failed');
    },
  });

  const handleTestConnection = () => {
    mutation.mutate({ serverUrl: baseURL, username, password });
  };

  return (
    <Card title="Jamf Pro API Explorer & Diagnostics" className="mb-8">
      <div className="space-y-4">
        <div>
          <label className="block font-semibold">Jamf Pro Server URL</label>
          <input type="text" value={baseURL} onChange={e => setBaseURL(e.target.value)} className="w-full p-2 border rounded" placeholder="https://yourserver.jamfcloud.com" />
        </div>
        <div className="flex gap-4">
          <div className="flex-1">
            <label className="block font-semibold">Username</label>
            <input type="text" value={username} onChange={e => setUsername(e.target.value)} className="w-full p-2 border rounded" />
          </div>
          <div className="flex-1">
            <label className="block font-semibold">Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="w-full p-2 border rounded" />
          </div>
        </div>
        <button onClick={handleTestConnection} className="bg-blue-700 text-white px-4 py-2 rounded hover:bg-blue-800" disabled={mutation.isPending}>
          {mutation.isPending ? 'Testing...' : 'Test Connection'}
        </button>
        {mutation.isPending && <div className="text-blue-600">Testing connection...</div>}
        {error && <div className="text-red-600">{error}</div>}
        {result && (
          <div className="mt-4 p-4 bg-gray-100 rounded">
            <div className="font-semibold">Jamf Pro Version:</div>
            <div>{result.version || 'Unknown'}</div>
            <div className="font-semibold mt-2">Connection Status:</div>
            <div className={result.success ? 'text-green-600' : 'text-red-600'}>{result.success ? 'Success' : 'Failed'}</div>
            {result.error && <div className="text-red-600">{result.error}</div>}
          </div>
        )}
        <div className="mt-6">
          <a href="https://developer.jamf.com/jamf-pro/reference/classic-api" target="_blank" rel="noopener noreferrer" className="text-blue-700 underline">Jamf Pro API Reference</a>
          <span className="mx-2">|</span>
          <a href="https://www.postman.com/jamfpro/jamf-public-collections/collection/nmdfdo1/classic-api-v10-35-0?action=share&source=collection_link&creator=17761125" target="_blank" rel="noopener noreferrer" className="text-blue-700 underline">Postman Collection</a>
        </div>
      </div>
    </Card>
  );
};

export default APIExplorer;
