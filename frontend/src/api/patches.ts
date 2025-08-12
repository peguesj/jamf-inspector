import type { JamfPatch } from '../../../types/models';
import { JamfProxyRequest, JamfProxyResponse } from '../../../types/api';
import { getSavedJamfConfig } from './jamfConfig';

/**
 * Fetch all Jamf Pro patches via backend proxy
 * @returns {Promise<JamfPatch[]>}
 * @see /docs/AUTHORITATIVE.md
 */
export async function fetchPatches(): Promise<JamfPatch[]> {
  const config = await getSavedJamfConfig();
  const payload: JamfProxyRequest = {
    baseURL: config.baseURL,
    path: '/JSSResource/patches',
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
  if (!res.ok) throw new Error('Failed to fetch patches');
  const data: JamfProxyResponse = await res.json();
  return data.data?.patches || [];
}
