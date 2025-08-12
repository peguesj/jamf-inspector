import type { JamfPolicy } from '../../../types/models';
import { JamfProxyRequest, JamfProxyResponse } from '../../../types/api';
import { getSavedJamfConfig } from './jamfConfig';

/**
 * Fetch all Jamf Pro policies via backend proxy
 * @returns {Promise<JamfPolicy[]>}
 * @see /docs/AUTHORITATIVE.md
 */
export async function fetchPolicies(): Promise<JamfPolicy[]> {
  const config = await getSavedJamfConfig();
  
  const payload: JamfProxyRequest = {
    baseURL: config.baseURL,
    path: '/JSSResource/policies',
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
    throw new Error(`Failed to fetch policies: ${error}`);
  }
  const data: JamfProxyResponse = await res.json();
  return data.data?.policies || [];
}
