import type { JamfComputer } from '../../../types/models';
import { JamfProxyRequest, JamfProxyResponse } from '../../../types/api';
import { getSavedJamfConfig } from './jamfConfig';

/**
 * Fetch all Jamf Pro devices via backend proxy
 * Uses the saved Jamf connection from config
 * @returns {Promise<JamfComputer[]>}
 * @see /docs/AUTHORITATIVE.md
 */
export async function fetchDevices(): Promise<JamfComputer[]> {
  const config = await getSavedJamfConfig();
  
  const payload: JamfProxyRequest = {
    baseURL: config.baseURL,
    path: '/JSSResource/computers',
    method: 'GET',
    headers: {},
    username: config.username,
    password: config.password,
  };
  
  const res = await fetch('/api/proxy', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  
  if (!res.ok) {
    const error = await res.text();
    throw new Error(`Failed to fetch devices: ${error}`);
  }
  
  const data: JamfProxyResponse = await res.json();
  return data.data?.computers || [];
}
